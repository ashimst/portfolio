import { useEffect, useRef } from 'react';

// A dotted Himalayan ridgeline, drawn once per resize/theme (no loop).
// Fixed summits so the skyline is the same on every visit: three dominant
// massifs with flanks that steepen into pointed summits, lesser peaks between them, and a
// rough crest. The flank facing the light carries the alpenglow; the far
// flank falls into shadow sooner.
const PEAKS = [
  // [position (0..1 of width), height (0..1 of canvas), left slope, right slope]
  // slopes are in canvas heights of drop per canvas height of run, so the
  // mountains keep their pitch at any aspect ratio; three massifs dominate
  [0.03, 0.5, 0.9, 0.8], [0.12, 0.64, 0.85, 1.1], [0.235, 0.9, 0.75, 0.95],
  [0.3, 0.68, 1.1, 0.85], [0.4, 0.55, 0.85, 0.95], [0.47, 0.72, 1.0, 1.15],
  [0.565, 1.0, 0.7, 0.85], [0.645, 0.76, 1.05, 0.8], [0.73, 0.58, 0.9, 0.9],
  [0.83, 0.86, 0.8, 0.95], [0.905, 0.64, 1.05, 0.8], [0.975, 0.52, 0.85, 0.85],
];

function hash(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

// smooth value noise, so the crest is jagged but not pixel static
function vnoise(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 101.7);
  const b = hash(i + 1 + seed * 101.7);
  return a + (b - a) * f * f * (3 - 2 * f) - 0.5;
}

function massif(u, aspect) {
  let h = 0.2 + vnoise(u * 5, 1) * 0.08;
  for (const [p, height, sl, sr] of PEAKS) {
    const d = (u - p) * aspect;
    // |d|^0.85: the flank steepens toward the summit, so tops come to a point
    h = Math.max(h, height - Math.pow(Math.abs(d), 0.85) * (d < 0 ? sl : sr));
  }
  return h;
}

function ridgeAt(u, aspect) {
  let h = massif(u, aspect);
  // rougher on the high ground, like broken rock and cornices
  const rough = vnoise(u * 38, 2) * 0.05 + vnoise(u * 110, 3) * 0.022 + vnoise(u * 260, 4) * 0.008;
  h += rough * (0.4 + h);
  return Math.max(0.08, Math.min(1, h));
}

export default function RidgeField({ className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastW = 0;
    let lastH = 0;
    // Size comes from the ResizeObserver entry, which arrives after the browser's
    // own layout: reading getBoundingClientRect at mount forced a full-page layout.
    const draw = (force, size) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const { width: w, height: h } = size ?? { width: lastW, height: lastH };
      if (!w || !h) return;
      // the ResizeObserver's first callback repeats the mount draw: skip it
      if (force !== true && w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const rgb = getComputedStyle(document.documentElement).getPropertyValue('--ridge').trim() || '255 122 69';
      const [r, g, b] = rgb.split(/\s+/).map(Number);
      const aspect = w / h;
      // Dots are binned by alpha so the canvas switches fillStyle 32 times,
      // not once per dot (string formatting dominated the draw on phones).
      const BINS = 32;
      const bins = Array.from({ length: BINS }, () => []);
      const gap = w < 640 ? 6 : 7;
      const dot = w < 640 ? 1.2 : 1.35;

      for (let x = gap / 2; x < w; x += gap) {
        const u = x / w;
        const crest = h - ridgeAt(u, aspect) * h;
        // light from the left: flanks rising to the right are lit, the others shade quicker
        const lit = massif(u + 0.004, aspect) >= massif(u - 0.004, aspect);
        const fall = lit ? 1.9 : 2.8;
        for (let y = Math.ceil(crest / gap) * gap; y < h; y += gap) {
          const depth = (y - crest) / (h - crest + 1);
          // lit crest (alpenglow on snow), falling into shadow
          const a = Math.max(0, 0.16 + 0.84 * Math.pow(1 - depth, fall) - 0.02 + (hash(x * 3.1 + y) - 0.5) * 0.08);
          if (a < 0.03) continue;
          bins[Math.min(BINS - 1, Math.round(Math.min(1, a) * (BINS - 1)))].push(x - dot / 2, y - dot / 2);
        }
      }
      for (let k = 1; k < BINS; k++) {
        const list = bins[k];
        if (!list.length) continue;
        ctx.fillStyle = `rgb(${r} ${g} ${b} / ${(k / (BINS - 1)).toFixed(3)})`;
        // one path and one fill per alpha bin, not one fillRect per dot
        ctx.beginPath();
        for (let i = 0; i < list.length; i += 2) ctx.rect(list[i], list[i + 1], dot, dot);
        ctx.fill();
      }
    };

    // Scenery: the draw waits for an idle moment so it never joins the load's
    // long tasks; the canvas is empty (transparent) until then.
    let idle = 0;
    const later = (fn) => {
      if ('cancelIdleCallback' in window) window.cancelIdleCallback(idle);
      idle = 'requestIdleCallback' in window ? window.requestIdleCallback(fn) : setTimeout(fn, 300);
    };
    const redraw = () => later(() => draw(true));
    const ro = new ResizeObserver(([entry]) => {
      const size = { width: entry.contentRect.width, height: entry.contentRect.height };
      later(() => draw(false, size));
    });
    ro.observe(canvas);
    window.addEventListener('themechange', redraw);
    return () => {
      if ('cancelIdleCallback' in window) window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      ro.disconnect();
      window.removeEventListener('themechange', redraw);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
}
