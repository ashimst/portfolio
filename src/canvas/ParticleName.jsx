import { useEffect, useRef } from 'react';
import { rasterizeElement, sampleAlpha, cssRgb } from './htmlInCanvas';

/*
  Particle name. The real <h1> stays in the DOM (selectable, crawlable, read by
  screen readers). Its pixels come from htmlInCanvas: on browsers with
  HTML-in-Canvas the browser paints the actual element (exact font, opsz,
  kerning); elsewhere each word is drawn with fillText at the rect the browser
  laid it out at. The pixels are sampled into typed arrays and the particles
  rise from the ridgeline into the letters once on load (≤ 1.25 s, swept left
  to right). Afterwards the pointer pushes them apart and springs pull them
  home. The loop sleeps whenever nothing moves, offscreen, or in a hidden tab.

  data-particles on the <h1>: "pending" hides the DOM glyphs until the first
  frame; "on" while the canvas is the visible text; "off" restores DOM text.
  A `particles:out` event on the <h1> (from disintegrate, on its first particle
  frame) hands the name over: this canvas clears and stops, and the DOM text
  takes back its colour (disintegrate has hidden it on that same frame), so a
  later reveal(h1) after an interrupted exit shows the name again.
  onIntroStart (optional) fires when the particles start rising.
*/

const INTRO_MS = 1250;
const MAX_PARTICLES = 9000;
// Phones and low-core machines draw the same name with fewer, slightly larger
// grains: every frame of the intro stays well inside one task.
function particleBudget() {
  const small = window.innerWidth < 768;
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  return small || weak ? 3200 : MAX_PARTICLES;
}
// share of the line height, from the bottom, that catches the alpenglow
const GLOW_BAND = 0.3;

const easeOut = (t) => 1 - Math.pow(1 - t, 4);

function rand(i) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function mix(a, b, t) {
  const pa = a.split(/\s+/).map(Number);
  const pb = b.split(/\s+/).map(Number);
  return pa.map((v, k) => Math.round(v + ((pb[k] ?? v) - v) * t)).join(' ');
}

export default function ParticleName({ containerRef, nameRef, onIntroStart }) {
  const canvasRef = useRef(null);
  const introCb = useRef(onIntroStart);
  introCb.current = onIntroStart;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const name = nameRef.current;
    if (!canvas || !container || !name) return;

    const setState = (s) => name.setAttribute('data-particles', s);
    const ctx = canvas.getContext('2d');
    if (!ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setState('off');
      return;
    }

    let disposed = false;
    let gaveUp = false;
    let handedOff = false;
    let lastT = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let introStart = 0;
    let introDone = false;
    let n = 0;
    let size = 2;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let buildSeq = 0;
    let styles = ['rgb(238 241 244)', 'rgb(238 241 244)', 'rgb(238 241 244)'];
    // particles are stored sorted by tint tier; tierEnd[k] is the end index of tier k
    const tierEnd = [0, 0, 0];
    const pointer = { x: -1e4, y: -1e4, active: false };

    let px, py, vx, vy, tx, ty, sx, sy, delay, swirl;

    const readColor = () => {
      const base = cssRgb('--particle', '238 241 244');
      const ridge = cssRgb('--ridge', '255 122 69');
      styles = [`rgb(${base})`, `rgb(${mix(base, ridge, 0.12)})`, `rgb(${mix(base, ridge, 0.26)})`];
    };

    async function buildTargets() {
      const seq = ++buildSeq;
      const raster = await rasterizeElement(name, { scale: 1, ink: '#000' });
      if (disposed || seq !== buildSeq) return false;
      const rect = container.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      if (!raster) { n = 0; return false; }

      const fontPx = parseFloat(getComputedStyle(name).fontSize) || 100;
      const { pts, step } = sampleAlpha(raster, {
        max: particleBudget(),
        step: Math.max(2.2, Math.min(5, fontPx / 40)),
        threshold: 140,
      });

      // line boxes, for the alpenglow tint near the bottom of each line's glyphs
      const lines = [...name.querySelectorAll('[data-line]')].map((l) => {
        const r = l.getBoundingClientRect();
        return [r.top - rect.top, r.bottom - rect.top];
      });
      const total = pts.length / 2;
      const tierOf = new Uint8Array(total);
      const counts = [0, 0, 0];
      for (let i = 0; i < total; i++) {
        const y = pts[i * 2 + 1] - rect.top;
        let tier = 0;
        for (const [t, b] of lines) {
          if (y >= t && y <= b + (b - t) * 0.2) {
            const f = (y - t) / (b - t); // 0 top .. 1 bottom of line box
            tier = f > 1 - GLOW_BAND * 0.45 ? 2 : f > 1 - GLOW_BAND ? 1 : 0;
            break;
          }
        }
        tierOf[i] = tier;
        counts[tier]++;
      }
      tierEnd[0] = counts[0];
      tierEnd[1] = counts[0] + counts[1];
      tierEnd[2] = total;
      const cursor = [0, counts[0], counts[0] + counts[1]];

      n = total;
      size = step * 0.74;
      px = new Float32Array(n); py = new Float32Array(n);
      vx = new Float32Array(n); vy = new Float32Array(n);
      tx = new Float32Array(n); ty = new Float32Array(n);
      sx = new Float32Array(n); sy = new Float32Array(n);
      delay = new Float32Array(n); swirl = new Float32Array(n);

      for (let k = 0; k < total; k++) {
        const i = cursor[tierOf[k]]++;
        tx[i] = pts[k * 2] - rect.left;
        ty[i] = pts[k * 2 + 1] - rect.top;
        // rise out of the ridgeline band below the name
        sx[i] = tx[i] + (rand(k) - 0.5) * W * 0.35;
        sy[i] = H * (0.78 + rand(k + 7) * 0.22);
        delay[i] = (tx[i] / W) * 320 + rand(k + 3) * 160;
        swirl[i] = (rand(k + 11) - 0.5) * 90;
        if (introDone) { px[i] = tx[i]; py[i] = ty[i]; } else { px[i] = sx[i]; py[i] = sy[i]; }
      }
      return true;
    }

    function draw(alpha = 1) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = alpha;
      const s = size;
      const h = s / 2;
      let i = 0;
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = styles[k];
        for (const end = tierEnd[k]; i < end; i++) ctx.fillRect(px[i] - h, py[i] - h, s, s);
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      raf = 0;
      if (disposed || handedOff || !visible || document.hidden) { running = false; return; }

      if (!introDone) {
        const t0 = now - introStart;
        const span = INTRO_MS - 480;
        for (let i = 0; i < n; i++) {
          let t = (t0 - delay[i]) / span;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const e = easeOut(t);
          px[i] = sx[i] + (tx[i] - sx[i]) * e + Math.sin(t * Math.PI) * swirl[i];
          py[i] = sy[i] + (ty[i] - sy[i]) * e;
        }
        draw(Math.min(1, 0.25 + t0 / 500));
        if (t0 >= INTRO_MS) {
          introDone = true;
          for (let i = 0; i < n; i++) { px[i] = tx[i]; py[i] = ty[i]; }
          draw(1);
          running = false;
          return; // sleep until the pointer arrives
        }
        raf = requestAnimationFrame(frame);
        return;
      }

      // interactive phase: pointer repulsion + spring home, integrated per 60 Hz step
      // so 120 Hz displays get the same feel
      const dt = lastT ? Math.min(32, Math.max(1, now - lastT)) : 16.67;
      lastT = now;
      const f = dt / 16.67;
      const spring = 0.06 * f;
      const damp = Math.pow(0.84, f);
      const R = 110;
      const R2 = R * R;
      const pxp = pointer.x;
      const pyp = pointer.y;
      const act = pointer.active;
      let energy = 0;
      for (let i = 0; i < n; i++) {
        let ux = vx[i];
        let uy = vy[i];
        if (act) {
          const dx = px[i] - pxp;
          const dy = py[i] - pyp;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const force = (1 - d / R) * 2.4 * f;
            ux += (dx / d) * force;
            uy += (dy / d) * force;
          }
        }
        ux = (ux + (tx[i] - px[i]) * spring) * damp;
        uy = (uy + (ty[i] - py[i]) * spring) * damp;
        vx[i] = ux;
        vy[i] = uy;
        px[i] += ux * f;
        py[i] += uy * f;
        const e = (ux < 0 ? -ux : ux) + (uy < 0 ? -uy : uy);
        if (e > energy) energy = e;
      }
      draw(1);
      if (!(energy > 0.04 || act)) lastT = 0;
      // keep going while anything still moves visibly (max, not mean: a few
      // displaced particles among 9k must not be snapped home early)
      if (energy > 0.04 || act) raf = requestAnimationFrame(frame);
      else {
        // settled: snap exactly home so the resting frame is crisp
        for (let i = 0; i < n; i++) { px[i] = tx[i]; py[i] = ty[i]; vx[i] = vy[i] = 0; }
        draw(1);
        running = false;
      }
    }

    const wake = () => {
      if (running || disposed || handedOff || !n) return;
      running = true;
      lastT = 0;
      raf = requestAnimationFrame(frame);
    };

    // the pointer is "active" only while it moves; a resting cursor lets the loop sleep
    let idleTimer = 0;
    const onIdle = () => { pointer.active = false; wake(); };
    const onMove = (e) => {
      if (e.pointerType === 'touch' || !introDone || handedOff) return;
      const r = container.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(onIdle, 400);
      wake();
    };
    const onLeave = () => { pointer.active = false; pointer.x = pointer.y = -1e4; wake(); };

    let resizeTimer = 0;
    let lastW = 0;
    const onResize = () => {
      // mobile URL-bar collapse fires resize on scroll; only a width change re-lays the name
      if (container.clientWidth === lastW) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(async () => {
        if (disposed || handedOff) return;
        lastW = container.clientWidth;
        const ok = await buildTargets();
        if (!ok) return;
        if (introDone) draw(1);
        else wake();
      }, 120);
    };
    const onTheme = () => { readColor(); if (introDone && !handedOff) draw(1); };
    const onVisibility = () => { if (!document.hidden && !introDone) wake(); };
    // disintegrate() takes the name over: get out of its way at once
    const onHandOff = () => {
      handedOff = true;
      cancelAnimationFrame(raf);
      clearTimeout(idleTimer);
      running = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // disintegrate hid the element this same frame; give the DOM text its colour
      // back so a reveal() after an interrupted exit shows the name, not nothing
      setState('off');
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !introDone) wake();
    });

    // If fonts or layout are slow, give the DOM text back, and never take it away again.
    const failSafe = setTimeout(() => { if (!n) { gaveUp = true; setState('off'); } }, 1200);

    (async () => {
      try {
        const fam = getComputedStyle(name).fontFamily;
        await document.fonts.load(`720 100px ${fam}`);
        await document.fonts.ready;
      } catch { /* draw with whatever loaded */ }
      if (disposed) return;
      readColor();
      const ok = await buildTargets();
      if (disposed || gaveUp) return;
      clearTimeout(failSafe);
      if (!ok || !n) { setState('off'); return; }
      setState('on');
      lastW = container.clientWidth;
      introStart = performance.now();
      introCb.current?.();
      io.observe(container);
      container.addEventListener('pointermove', onMove);
      container.addEventListener('pointerleave', onLeave);
      name.addEventListener('particles:out', onHandOff);
      window.addEventListener('resize', onResize);
      window.addEventListener('themechange', onTheme);
      document.addEventListener('visibilitychange', onVisibility);
      wake();
    })();

    return () => {
      disposed = true;
      clearTimeout(failSafe);
      clearTimeout(resizeTimer);
      clearTimeout(idleTimer);
      cancelAnimationFrame(raf);
      io.disconnect();
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerleave', onLeave);
      name.removeEventListener('particles:out', onHandOff);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('themechange', onTheme);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [containerRef, nameRef]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
