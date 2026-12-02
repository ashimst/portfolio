/*
  Particle disintegration / assembly for any DOM element.

    disintegrate(el, opts?) -> Promise<void>   pixels blow up and away, el stays hidden
    assemble(el, opts?)     -> Promise<void>   particles gather into el, then el is revealed
    cancelParticles()                          finish the running effect now (resolves it)
    reveal(el)                                 undo the hidden state disintegrate leaves

  opts: { duration = 760 (ms, clamped so the whole call ≤ 900 ms), maxParticles (≤ 8000),
          color ('r g b', default --particle), accent ('r g b', default --ridge),
          signal (AbortSignal) }

  Engine: one fixed, pointer-events:none overlay canvas, created on demand and
  removed when idle; typed arrays (no per-particle objects); one rAF loop; DPR
  capped at 1.5; Canvas2D with a sampling step chosen to stay ≤ 8k particles.
  A new call finishes (and resolves) the previous one. A hidden tab finishes
  the effect at once instead of burning frames. The promise always settles by
  900 ms after the call (a timer backs up the rAF loop). Under
  prefers-reduced-motion both directions are a 150 ms opacity crossfade.
  The element receives a non-bubbling `particles:out` / `particles:in` event
  when an effect becomes visible (first particle frame or crossfade start), so a component drawing that element elsewhere (the
  hero's ParticleName) can stand down.
*/
import { rasterizeElement, sampleAlpha, cssRgb } from './htmlInCanvas';

const HARD_CAP = 900;
const DPR_CAP = 1.5;
const MAX_P = 8000;
const ALPHA_LEVELS = 8;
const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';

let overlay = null;
let octx = null;
let raf = 0;
let job = null;
let dpr = 1;
let vw = 0;
let vh = 0;

const hiddenPrev = new WeakMap();

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function rand(i) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function hide(el) {
  if (!hiddenPrev.has(el)) hiddenPrev.set(el, el.style.visibility);
  el.style.visibility = 'hidden';
}

export function reveal(el) {
  if (!el) return;
  if (hiddenPrev.has(el)) {
    el.style.visibility = hiddenPrev.get(el);
    hiddenPrev.delete(el);
  } else {
    el.style.visibility = '';
  }
}

function ensureOverlay() {
  if (!overlay) {
    overlay = document.createElement('canvas');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:40;contain:strict;';
    octx = overlay.getContext('2d');
  }
  dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
  vw = window.innerWidth;
  vh = window.innerHeight;
  const w = Math.round(vw * dpr);
  const h = Math.round(vh * dpr);
  if (overlay.width !== w) overlay.width = w;
  if (overlay.height !== h) overlay.height = h;
  // CSS box = the layout viewport the backing store was sized from (100vh is the large viewport on mobile)
  overlay.style.width = `${vw}px`;
  overlay.style.height = `${vh}px`;
  if (!overlay.isConnected) document.body.appendChild(overlay);
  return octx;
}

function removeOverlay() {
  if (overlay && overlay.isConnected) {
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, overlay.width, overlay.height);
    overlay.remove();
    // release the full-viewport backing store; ensureOverlay resizes on next use
    overlay.width = 0;
    overlay.height = 0;
  }
}

function onVisibility() {
  if (document.hidden && job) finish(job);
}

// Tell a component drawing this element elsewhere (ParticleName) to stand down,
// on the frame the effect becomes visible, never earlier.
function announce(j) {
  if (j.announced) return;
  j.announced = true;
  j.el.dispatchEvent(new CustomEvent(j.mode === 'out' ? 'particles:out' : 'particles:in'));
}

function finish(j) {
  if (j.done) return;
  j.done = true;
  clearTimeout(j.timer);
  j.signal?.removeEventListener('abort', j.onAbort);
  if (j.anim) {
    try { j.anim.cancel(); } catch { /* detached */ }
  }
  announce(j);
  if (j.mode === 'out') hide(j.el);
  else reveal(j.el);
  if (job === j) {
    job = null;
    cancelAnimationFrame(raf);
    raf = 0;
    removeOverlay();
    document.removeEventListener('visibilitychange', onVisibility);
  }
  j.resolve();
}

export function cancelParticles() {
  if (job) finish(job);
}

function crossfade(j) {
  const { el, mode } = j;
  announce(j);
  if (mode === 'in') reveal(el);
  try {
    j.anim = el.animate(
      mode === 'out' ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }],
      { duration: 150, easing: EASE_OUT, fill: 'forwards' },
    );
    j.anim.onfinish = () => finish(j);
  } catch {
    finish(j);
  }
}

function run(el, mode, opts = {}) {
  if (job) finish(job);
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  const j = { el, mode, resolve, done: false, t0: performance.now(), signal: opts.signal };
  if (!el || !el.isConnected || opts.signal?.aborted) {
    j.done = true;
    if (el && mode === 'out') hide(el);
    if (el && mode === 'in') reveal(el);
    resolve();
    return promise;
  }
  job = j;
  j.onAbort = () => finish(j);
  opts.signal?.addEventListener('abort', j.onAbort, { once: true });
  j.timer = setTimeout(() => finish(j), HARD_CAP);
  document.addEventListener('visibilitychange', onVisibility);
  if (mode === 'in') announce(j);

  if (reducedMotion() || document.hidden) {
    crossfade(j);
    return promise;
  }
  if (mode === 'in') hide(el);
  start(j, opts);
  return promise;
}

async function start(j, opts) {
  const { el, mode } = j;
  const color = opts.color || cssRgb('--particle', '238 241 244');
  const accent = opts.accent || cssRgb('--ridge', '255 122 69');

  let raster = null;
  try {
    raster = await rasterizeElement(el, { scale: 1, ink: '#000' });
  } catch { /* fall through to crossfade */ }
  if (j.done) return;

  const phone = window.innerWidth < 640;
  const max = Math.min(MAX_P, opts.maxParticles ?? (phone ? 3500 : 7000));
  const sample = raster ? sampleAlpha(raster, { max, minStep: phone ? 2.5 : 2 }) : null;
  const elapsed = performance.now() - j.t0;
  const duration = Math.min(opts.duration ?? 760, HARD_CAP - elapsed - 40);
  if (!sample || !sample.pts.length || duration < 240) {
    crossfade(j);
    return;
  }

  const { pts, step } = sample;
  const n = pts.length / 2;
  const hx = new Float32Array(n);
  const hy = new Float32Array(n);
  const vx = new Float32Array(n);
  const rise = new Float32Array(n);
  const ph = new Float32Array(n);
  const dl = new Float32Array(n);
  const acc = new Uint8Array(n);
  const cx = new Float32Array(n);
  const cy = new Float32Array(n);
  const cs = new Float32Array(n);
  const bucket = new Uint8Array(n);
  const order = new Uint16Array(n);
  const counts = new Uint32Array(ALPHA_LEVELS * 2 + 1);

  const r = el.getBoundingClientRect();
  const minX = r.left;
  const spanW = Math.max(1, r.width);
  const lift = Math.max(48, Math.min(180, r.height * 1.4));
  const sweep = duration * 0.3;
  for (let i = 0; i < n; i++) {
    hx[i] = pts[i * 2];
    hy[i] = pts[i * 2 + 1];
    // drift: up and slightly downwind, wider for particles from the top of glyphs
    vx[i] = (rand(i) - 0.35) * lift * 0.9;
    rise[i] = lift * (0.55 + rand(i + 5) * 0.9);
    ph[i] = rand(i + 9) * Math.PI * 2;
    // left-to-right sweep, the same direction the hero name assembles
    const sx = (hx[i] - minX) / spanW;
    dl[i] = sx * sweep + rand(i + 3) * duration * 0.08;
    acc[i] = rand(i + 17) < 0.14 ? 1 : 0;
  }
  const life = duration - sweep - duration * 0.08;
  const size = step * 1.02;

  ensureOverlay();
  const styles = [];
  for (let c = 0; c < 2; c++) {
    const rgb = c ? accent : color;
    for (let a = 1; a <= ALPHA_LEVELS; a++) styles[c * ALPHA_LEVELS + a] = `rgb(${rgb} / ${(a / ALPHA_LEVELS).toFixed(3)})`;
  }

  const animStart = performance.now();
  let first = true;

  const frame = (now) => {
    raf = 0;
    if (j.done) return;
    if (first) {
      // swap: the element disappears on the same frame its particles appear
      announce(j);
      if (mode === 'out') hide(el);
      first = false;
    }
    const el_t = now - animStart;
    counts.fill(0);
    for (let i = 0; i < n; i++) {
      let t = (el_t - dl[i]) / life;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      let a;
      let k; // displacement factor 0 (home) .. 1 (fully scattered)
      if (mode === 'out') {
        k = t * 0.35 + t * t * 0.65; // drifts off, picking up speed like ash in an updraft
        a = 1 - t * t * (3 - 2 * t);
      } else {
        const e = 1 - Math.pow(1 - t, 4); // strong ease-out landing
        k = 1 - e;
        a = t < 0.02 ? 0 : Math.min(1, e * 1.25);
      }
      const wob = Math.sin(k * 5 + ph[i]) * 10 * k;
      cx[i] = hx[i] + vx[i] * k + wob;
      cy[i] = hy[i] - rise[i] * k;
      cs[i] = size * (1 - 0.5 * k);
      const lvl = Math.round(a * ALPHA_LEVELS);
      // accent embers only once they have left the letterform
      const b = lvl === 0 ? 0 : (acc[i] && k > 0.12 ? ALPHA_LEVELS : 0) + lvl;
      bucket[i] = b;
      counts[b]++;
    }
    // counting sort by style so each fillStyle is set once per frame
    let sum = 0;
    for (let b = 0; b < counts.length; b++) { const c = counts[b]; counts[b] = sum; sum += c; }
    for (let i = 0; i < n; i++) order[counts[bucket[i]]++] = i;

    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, vw, vh);
    let b = -1;
    for (let o = 0; o < n; o++) {
      const i = order[o];
      const bi = bucket[i];
      if (bi === 0) continue;
      if (bi !== b) { b = bi; octx.fillStyle = styles[bi]; }
      const s = cs[i];
      octx.fillRect(cx[i] - s / 2, cy[i] - s / 2, s, s);
    }

    if (el_t >= duration) {
      finish(j);
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

/**
 * Blow `el` into particles that drift up and away. Resolves when finished
 * (≤ 900 ms); `el` is left with visibility:hidden — call reveal(el) to undo.
 * @param {Element} el
 * @param {{duration?: number, maxParticles?: number, color?: string, accent?: string, signal?: AbortSignal}} [opts]
 * @returns {Promise<void>}
 */
export function disintegrate(el, opts) {
  return run(el, 'out', opts);
}

/**
 * Gather particles into `el`, then reveal it. Resolves when finished (≤ 900 ms).
 * @param {Element} el
 * @param {{duration?: number, maxParticles?: number, color?: string, accent?: string, signal?: AbortSignal}} [opts]
 * @returns {Promise<void>}
 */
export function assemble(el, opts) {
  return run(el, 'in', opts);
}
