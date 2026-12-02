/*
  Rasterize a live DOM element into a canvas, so particle effects can sample
  its real pixels.

  Two paths, one interface (rasterizeElement → { canvas, x, y, width, height, method }):

  1. HTML-in-Canvas (WICG, https://github.com/WICG/html-in-canvas; flag-gated
     in Chromium). A clone of the element is placed inside a hidden
     <canvas content="drawable" layoutsubtree> as a `drawable` child, the
     browser lays it out with the real font (opsz, kerning, features), and on
     the canvas `paint` event we call ctx.drawElementImage(child, x, y).
     Both attribute spellings are set: `layoutsubtree` (original explainer) and
     `content="drawable"` + `drawable` (current explainer).
  2. Fallback: text is drawn with fillText, one word at a time, at the exact
     client rects the browser laid out (Range.getClientRects), with the
     element's computed font, letter-spacing and kerning. Backgrounds and
     same-origin images are copied too, so a generic element still reads.

  The result canvas is in CSS pixels × scale, aligned so that canvas (0,0)
  maps to viewport point (x, y). Only alpha matters to the particle code;
  `ink` forces one solid colour for text (handy when the DOM text is
  transparent because a canvas is currently drawing it).
*/

const HIC_TIMEOUT_MS = 160;

let supportCache = null;

export function supportsHtmlInCanvas() {
  if (supportCache !== null) return supportCache;
  try {
    const ctxProto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    const canvasProto = window.HTMLCanvasElement && HTMLCanvasElement.prototype;
    supportCache = !!(
      ctxProto &&
      canvasProto &&
      typeof ctxProto.drawElementImage === 'function' &&
      ('onpaint' in canvasProto || typeof canvasProto.requestPaint === 'function')
    );
  } catch {
    supportCache = false;
  }
  return supportCache;
}

const INHERITED = [
  'font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch',
  'font-variation-settings', 'font-feature-settings', 'font-optical-sizing',
  'font-kerning', 'letter-spacing', 'word-spacing', 'line-height', 'text-transform',
  'text-align', 'white-space', 'text-rendering', '-webkit-font-smoothing',
];

/* ---------------- HTML-in-Canvas path ---------------- */

function rasterizeWithHic(el, rect, { scale, pad, ink }) {
  return new Promise((resolve) => {
    let done = false;
    let host = null;
    const finish = (result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (host) host.remove();
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), HIC_TIMEOUT_MS);

    try {
      const w = Math.ceil(rect.width + pad * 2);
      const h = Math.ceil(rect.height + pad * 2);
      host = document.createElement('canvas');
      host.setAttribute('layoutsubtree', '');
      host.setAttribute('content', 'drawable');
      host.setAttribute('aria-hidden', 'true');
      host.inert = true;
      host.width = Math.ceil(w * scale);
      host.height = Math.ceil(h * scale);
      host.style.cssText =
        `position:fixed;left:0;top:0;width:${w}px;height:${h}px;opacity:0.001;` +
        'pointer-events:none;z-index:-1;contain:strict;';

      // wrapper carries the padding so ink that overflows the border box
      // (descenders under a tight line-height) still lands on the canvas
      const wrap = document.createElement('div');
      wrap.setAttribute('drawable', '');
      wrap.style.cssText = `display:block;margin:0;padding:${pad}px;width:${w}px;height:${h}px;box-sizing:border-box;`;

      const clone = el.cloneNode(true);
      clone.removeAttribute('id');
      clone.removeAttribute('data-particles');
      clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      const cs = getComputedStyle(el);
      for (const p of INHERITED) clone.style.setProperty(p, cs.getPropertyValue(p));
      clone.style.setProperty('margin', '0');
      clone.style.setProperty('width', `${rect.width}px`);
      clone.style.setProperty('visibility', 'visible');
      clone.style.setProperty('opacity', '1');
      clone.style.setProperty('transform', 'none');
      if (ink) {
        clone.style.setProperty('color', ink);
        clone.style.setProperty('-webkit-text-fill-color', ink);
      }
      wrap.appendChild(clone);
      host.appendChild(wrap);

      const ctx = host.getContext('2d');
      host.onpaint = () => {
        try {
          ctx.reset?.();
          ctx.setTransform(scale, 0, 0, scale, 0, 0);
          ctx.drawElementImage(wrap, 0, 0);
          // copy out: the host is removed, and a plain canvas reads back freely
          const out = document.createElement('canvas');
          out.width = host.width;
          out.height = host.height;
          out.getContext('2d').drawImage(host, 0, 0);
          finish({ canvas: out, x: rect.left - pad, y: rect.top - pad, width: w, height: h, scale, method: 'html-in-canvas' });
        } catch {
          finish(null);
        }
      };
      document.body.appendChild(host);
      host.requestPaint?.();
    } catch {
      finish(null);
    }
  });
}

/* ---------------- fillText fallback path ---------------- */

function fontOf(cs) {
  // canvas `font` shorthand: style weight size family (stretch percentages are not accepted)
  return `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
}

function transformText(text, tt) {
  if (tt === 'uppercase') return text.toUpperCase();
  if (tt === 'lowercase') return text.toLowerCase();
  if (tt === 'capitalize') return text.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  return text;
}

function isTransparent(c) {
  return !c || c === 'transparent' || /rgba?\([^)]*,\s*0\s*\)$/.test(c) || /\/\s*0\s*\)$/.test(c);
}

function rasterizeWithText(el, rect, { scale, pad, ink }) {
  const w = Math.ceil(rect.width + pad * 2);
  const h = Math.ceil(rect.height + pad * 2);
  const out = document.createElement('canvas');
  out.width = Math.ceil(w * scale);
  out.height = Math.ceil(h * scale);
  const o = out.getContext('2d', { willReadFrequently: true });
  o.setTransform(scale, 0, 0, scale, 0, 0);
  const ox = rect.left - pad;
  const oy = rect.top - pad;

  // boxes and images first, text on top (paint order, roughly)
  const boxes = [el, ...el.querySelectorAll('*')];
  for (const node of boxes) {
    const cs = getComputedStyle(node);
    if (cs.visibility === 'hidden' && node !== el) continue;
    if (node.tagName === 'IMG' && node.complete && node.naturalWidth) {
      const r = node.getBoundingClientRect();
      try { o.drawImage(node, r.left - ox, r.top - oy, r.width, r.height); } catch { /* cross-origin */ }
      continue;
    }
    const bg = cs.backgroundColor;
    if (!isTransparent(bg)) {
      const r = node.getBoundingClientRect();
      o.fillStyle = bg;
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      o.beginPath();
      if (o.roundRect) o.roundRect(r.left - ox, r.top - oy, r.width, r.height, Math.min(rad, r.height / 2));
      else o.rect(r.left - ox, r.top - oy, r.width, r.height);
      o.fill();
    }
  }

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const metricsCache = new Map();
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent;
    if (!text.trim()) continue;
    const parent = node.parentElement;
    const cs = getComputedStyle(parent);
    const font = fontOf(cs);
    o.font = font;
    if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    if ('wordSpacing' in o) o.wordSpacing = cs.wordSpacing === 'normal' ? '0px' : cs.wordSpacing;
    if ('fontKerning' in o) o.fontKerning = cs.fontKerning === 'none' ? 'none' : 'normal';
    o.textBaseline = 'alphabetic';
    o.fillStyle = ink || (isTransparent(cs.color) ? `rgb(${cssRgb('--particle', '238 241 244')})` : cs.color);

    let asc = metricsCache.get(font);
    if (asc === undefined) {
      const m = o.measureText('Hg');
      asc = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * 0.8;
      metricsCache.set(font, asc);
    }

    // one word at a time at its laid-out rect: wrapping, alignment and
    // justification all come from the browser; kerning inside a word from fillText
    const re = /\S+/g;
    let mt;
    while ((mt = re.exec(text))) {
      range.setStart(node, mt.index);
      range.setEnd(node, mt.index + mt[0].length);
      const rects = range.getClientRects();
      if (!rects.length) continue;
      const word = transformText(mt[0], cs.textTransform);
      if (rects.length === 1) {
        const r = rects[0];
        o.fillText(word, r.left - ox, r.top - oy + asc);
      } else {
        // a word split across lines (hyphenation / break-all): per character
        for (let k = 0; k < mt[0].length; k++) {
          range.setStart(node, mt.index + k);
          range.setEnd(node, mt.index + k + 1);
          const r = range.getBoundingClientRect();
          if (r.width) o.fillText(word[k] ?? '', r.left - ox, r.top - oy + asc);
        }
      }
    }
  }
  range.detach?.();
  return { canvas: out, x: ox, y: oy, width: w, height: h, scale, method: 'filltext' };
}

/* ---------------- public ---------------- */

export function cssRgb(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/**
 * Rasterize `el` as it is currently laid out.
 * @param {Element} el
 * @param {{ scale?: number, pad?: number, ink?: string, prefer?: 'auto'|'text' }} [opts]
 * @returns {Promise<{canvas: HTMLCanvasElement, x: number, y: number, width: number, height: number, scale: number, method: 'html-in-canvas'|'filltext'} | null>}
 */
export async function rasterizeElement(el, opts = {}) {
  const scale = opts.scale ?? 1;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const pad = opts.pad ?? Math.ceil(Math.min(64, rect.height * 0.25));
  const o = { scale, pad, ink: opts.ink };
  if (opts.prefer !== 'text' && supportsHtmlInCanvas()) {
    const r = await rasterizeWithHic(el, rect, o);
    if (r) return r;
  }
  return rasterizeWithText(el, rect, o);
}

/** Synchronous fallback-only rasterization (no paint event round trip). */
export function rasterizeElementSync(el, opts = {}) {
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const pad = opts.pad ?? Math.ceil(Math.min(64, rect.height * 0.25));
  return rasterizeWithText(el, rect, { scale: opts.scale ?? 1, pad, ink: opts.ink });
}

/**
 * Sample the alpha of a rasterized element on a grid, capped at `max` points.
 * Returns interleaved viewport-space coords [x0, y0, x1, y1, ...] and the step.
 */
export function sampleAlpha(raster, { max = 8000, minStep = 2, threshold = 128, step: s0 } = {}) {
  const { canvas, scale, x, y } = raster;
  const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
  const cw = canvas.width;
  const ch = canvas.height;
  // estimate ink coverage to pick a step that lands near `max` in one pass
  let ink = 0;
  for (let i = 3; i < data.length; i += 4 * 7) if (data[i] > threshold) ink++;
  const inkPx = (ink * 7) / (scale * scale);
  let step = Math.max(minStep, s0 ?? Math.sqrt(inkPx / max));
  for (;;) {
    const pts = [];
    const sp = step * scale;
    for (let yy = sp / 2; yy < ch; yy += sp) {
      const row = Math.floor(yy) * cw;
      for (let xx = sp / 2; xx < cw; xx += sp) {
        if (data[(row + Math.floor(xx)) * 4 + 3] > threshold) pts.push(x + xx / scale, y + yy / scale);
      }
    }
    if (pts.length / 2 <= max) return { pts, step };
    step *= 1.1;
  }
}
