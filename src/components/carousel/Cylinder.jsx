import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, m, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'framer-motion';
import { dur, ease, spring } from '../../motion/tokens';
import CardFace from './CardFace';

const DEG = 180 / Math.PI;
const GAP = 18; // px between neighbouring faces at the rim
const SLOP = 6; // px of hysteresis before a press becomes a drag
const DECEL = 0.998; // Apple's scroll deceleration, used to project a fling
const STEP_SPRING = { ...spring.snappy, bounce: 0 }; // buttons apply no force: no bounce
const KEY_STEP = { duration: dur.fast, ease: ease.out }; // keys: short and plain
const KEY_REPEAT = { duration: 0 }; // a held key jumps, it never queues motion
const MIN_FACES = 10; // fewer faces than this and the neighbours turn edge-on

const mod = (a, n) => ((a % n) + n) % n;
const wrap180 = (a) => mod(a + 180, 360) - 180;
const circDist = (a, b, n) => {
  const d = mod(a - b, n);
  return Math.min(d, n - d);
};

// Opacity by angle from the viewer: 1 at the front, falling off toward the
// rim, 0 once the face turns away (it is backface-hidden there anyway).
function faceOpacity(angle) {
  const c = Math.cos(angle / DEG);
  return c <= 0.02 ? 0 : 0.06 + 0.94 * c ** 1.7;
}

function useGeometry(ref, n) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  const cardW = Math.round(Math.max(232, Math.min(304, (width || 1200) * 0.72)));
  const cardH = Math.round(cardW * 1.38);
  const step = 360 / n;
  // Radius at which neighbouring faces nearly touch. Few cards would make a
  // tiny prism, so keep a floor that still reads as a ring.
  const tight = n >= 3 ? (cardW / 2 + GAP / 2) / Math.tan(Math.PI / n) : 0;
  const radius = Math.round(Math.max(tight, cardW * 1.5));
  const perspective = Math.round(Math.max(1500, radius * 2.5));
  return { cardW, cardH, step, radius, perspective };
}

const Cylinder = forwardRef(function Cylinder({ projects, label, onActiveChange }, ref) {
  const n = projects.length;
  // A short list repeats around the ring so the cylinder still reads as one;
  // every index the visitor sees or hears is the project's, mod n.
  const faces = useMemo(() => {
    const k = Math.max(1, Math.ceil(MIN_FACES / n));
    return Array.from({ length: n * k }, (_, fi) => ({ fi, pi: fi % n, project: projects[fi % n] }));
  }, [projects, n]);
  const N = faces.length;
  const stageRef = useRef(null);
  const { cardW, cardH, step, radius, perspective } = useGeometry(stageRef, N);
  const reduce = useReducedMotion();

  // One source of truth: the cylinder's rotation in degrees. Everything else
  // (ring transform, face opacity, backdrop drift) derives from it.
  const rotation = useMotionValue(0);
  const radiusMV = useMotionValue(radius);
  useEffect(() => radiusMV.set(radius), [radius, radiusMV]);
  const ringTransform = useTransform([rotation, radiusMV], ([v, r]) => `translateZ(${-r}px) rotateY(${-v}deg)`);
  const driftTransform = useTransform([rotation, radiusMV], ([v, r]) => `translate3d(${-mod((v / DEG) * r * 0.3, 24)}px,0,0)`);

  const geo = useRef({ step, radius });
  geo.current = { step, radius };

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  // The front face at rest. Materials (glass vs solid) follow this, not `active`,
  // so backdrop-filter layers are never created or destroyed mid-gesture.
  const [settled, setSettled] = useState(0);
  const settle = useCallback(() => setSettled(activeRef.current), []);
  const anim = useRef(null);
  const target = useRef(0);
  const interacted = useRef(false);
  const linkRefs = useRef([]);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const [announce, setAnnounce] = useState('');

  useMotionValueEvent(rotation, 'change', (v) => {
    const i = mod(Math.round(v / geo.current.step), N);
    if (i !== activeRef.current) {
      activeRef.current = i;
      setActive(i);
    }
  });

  const springTo = useCallback(
    (to, transition) => {
      anim.current?.stop();
      target.current = to;
      const a = animate(rotation, to, reduce ? { duration: 0 } : transition);
      anim.current = a;
      a.then(() => {
        if (anim.current === a && !drag.current) settle();
      });
    },
    [rotation, reduce, settle],
  );

  const snapNearest = useCallback(
    (transition = spring.snappy) => {
      const s = geo.current.step;
      springTo(Math.round(rotation.get() / s) * s, transition);
    },
    [rotation, springTo],
  );

  const stepBy = useCallback(
    (dir, transition = STEP_SPRING) => {
      interacted.current = true;
      const s = geo.current.step;
      const from = rotation.isAnimating() ? target.current : rotation.get();
      springTo((Math.round(from / s) + dir) * s, transition);
    },
    [rotation, springTo],
  );

  // Shortest way round to the nearest face whose index is i modulo `size`
  // (size N for a face, n for a project).
  const goTo = useCallback(
    (i, size, transition = STEP_SPRING) => {
      interacted.current = true;
      const s = geo.current.step;
      const from = Math.round((rotation.isAnimating() ? target.current : rotation.get()) / s);
      let d = mod(i - mod(from, size), size);
      if (d > size / 2) d -= size;
      springTo((from + d) * s, transition);
    },
    [rotation, springTo],
  );
  const goToProject = useCallback((pi, transition) => goTo(pi, n, transition), [goTo, n]);

  useImperativeHandle(
    ref,
    () => ({ step: (dir) => stepBy(dir), goTo: (pi) => goToProject(pi) }),
    [stepBy, goToProject],
  );

  useEffect(() => {
    onActiveChange?.(active % n);
  }, [active, n, onActiveChange]);

  // Roving focus: if focus is inside the carousel, it follows the front card.
  useEffect(() => {
    const stage = stageRef.current;
    const link = linkRefs.current[active];
    if (stage && link && stage.contains(document.activeElement) && document.activeElement !== link) {
      link.focus({ preventScroll: true });
    }
  }, [active]);

  // Announce the front card once it settles, and only after the visitor acted.
  useEffect(() => {
    if (!interacted.current) return undefined;
    const t = setTimeout(() => setAnnounce(`Project ${(active % n) + 1} of ${n}: ${projects[active % n]?.title ?? ''}`), 260);
    return () => clearTimeout(t);
  }, [active, n, projects]);

  // Horizontal wheel / trackpad rotates; vertical wheel is left to the page.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    let settle;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      interacted.current = true;
      anim.current?.stop();
      const px = e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1);
      rotation.set(rotation.get() + (px / geo.current.radius) * DEG);
      clearTimeout(settle);
      settle = setTimeout(() => snapNearest(spring.snappy), 140);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      clearTimeout(settle);
      el.removeEventListener('wheel', onWheel);
    };
  }, [rotation, snapNearest]);

  useEffect(() => () => anim.current?.stop(), []);

  // ---- Pointer: 1:1 track, then a fling projected forward and snapped ----

  const onPointerDown = (e) => {
    if (drag.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    suppressClick.current = false;
    interacted.current = true;
    const wasMoving = rotation.isAnimating();
    anim.current?.stop(); // grabbing stops it dead
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, rot: rotation.get(), on: false, wasMoving, samples: [] };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.on) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null; // a vertical scroll, not ours
        if (d.wasMoving) snapNearest();
        return;
      }
      if (Math.abs(dx) < SLOP) return;
      d.on = true;
      d.x = e.clientX; // re-base so the face does not jump by the slop
      d.rot = rotation.get();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture unavailable: tracking still works inside the stage */
      }
      e.currentTarget.dataset.dragging = '';
    }
    // The front face sits at the radius, so px / r radians keeps it under the finger.
    rotation.set(d.rot - ((e.clientX - d.x) / geo.current.radius) * DEG);
    const t = e.timeStamp;
    d.samples.push({ t, x: e.clientX });
    while (d.samples.length > 2 && t - d.samples[0].t > 100) d.samples.shift();
  };

  const onPointerEnd = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    if (!d.on) {
      if (d.wasMoving) {
        suppressClick.current = true; // that press was a catch, not a click
        snapNearest();
      } else settle();
      return;
    }
    suppressClick.current = true;
    const { step: s, radius: r } = geo.current;
    let v = 0;
    const smp = d.samples;
    if (smp.length >= 2) {
      const a = smp[0];
      const b = smp[smp.length - 1];
      if (e.timeStamp - b.t < 80 && b.t > a.t) v = ((b.x - a.x) / (b.t - a.t)) * 1000;
    }
    const vDeg = -(v / r) * DEG;
    const cur = rotation.get();
    if (reduce) {
      springTo(Math.round(cur / s) * s, { duration: 0 });
      return;
    }
    const projected = cur + ((vDeg / 1000) * DECEL) / (1 - DECEL);
    const capped = Math.max(cur - 360, Math.min(cur + 360, projected));
    springTo(Math.round(capped / s) * s, { ...spring.fling, velocity: vDeg });
  };

  const onClickCapture = (e) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const onKeyDown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.repeat ? KEY_REPEAT : KEY_STEP;
    if (e.key === 'ArrowRight') stepBy(1, t);
    else if (e.key === 'ArrowLeft') stepBy(-1, t);
    else if (e.key === 'Home') goToProject(0, t);
    else if (e.key === 'End') goToProject(n - 1, t);
    else return;
    e.preventDefault();
  };

  const onSelect = (e, i) => {
    if (i !== activeRef.current) {
      e.preventDefault(); // a side face comes to the front first
      goTo(i, N);
    }
  };

  // Faces within this many steps of the front are visible enough to click.
  const reach = Math.max(1, Math.floor(80 / step));

  return (
    <div
      ref={stageRef}
      className="cyl-stage"
      style={{ height: cardH + 140, perspective: `${perspective}px` }}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
      onDragStart={(e) => e.preventDefault()}
    >
      <div aria-hidden className="cyl-backdrop">
        <div className="cyl-glow" />
        <m.div className="cyl-dots" style={{ transform: driftTransform }} />
      </div>
      <div aria-hidden className="cyl-floor" style={{ width: cardW * 2.4, top: `calc(50% + ${cardH / 2 + 6}px)` }} />

      <m.div className="cyl-ring" style={{ transform: ringTransform }}>
        {faces.map(({ fi, pi, project }) => (
          <CylinderFace
            key={`${project.slug}:${fi}:${N}`}
            project={project}
            i={fi}
            label={`${pi + 1} of ${n}`}
            step={step}
            radius={radius}
            cardW={cardW}
            cardH={cardH}
            rotation={rotation}
            distance={circDist(fi, active, N)}
            restDistance={circDist(fi, settled, N)}
            reach={reach}
            linkRef={(el) => {
              linkRefs.current[fi] = el;
            }}
            onSelect={onSelect}
          />
        ))}
      </m.div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </div>
  );
});

function CylinderFace({ project, i, label, step, radius, cardW, cardH, rotation, distance, restDistance, reach, linkRef, onSelect }) {
  const opacity = useTransform(rotation, (v) => faceOpacity(wrap180(i * step - v)));
  const front = distance === 0;
  // Glass on the front three only; the rest take the solid fill so the
  // number of blurred layers stays small. Measured from the resting front, so
  // the set only changes once motion has stopped.
  const material = restDistance <= 1 ? 'glass' : 'cyl-face--solid';

  return (
    <div
      className="cyl-slot"
      role="group"
      aria-roledescription="slide"
      aria-label={label}
      aria-hidden={front ? undefined : true}
      style={{
        width: cardW,
        height: cardH,
        marginLeft: -cardW / 2,
        marginTop: -cardH / 2,
        transform: `rotateY(${i * step}deg) translateZ(${radius}px)`,
        pointerEvents: distance <= reach ? 'auto' : 'none',
      }}
    >
      <m.div className={`cyl-face ${material} rounded-[var(--radius-glass)]`} style={{ opacity }} data-front={front || undefined}>
        <Link
          ref={linkRef}
          to={`/projects/${project.slug}`}
          tabIndex={front ? 0 : -1}
          draggable={false}
          onClick={(e) => onSelect(e, i)}
          className="cyl-link"
        >
          <CardFace project={project} variant="cylinder" front={front} />
        </Link>
      </m.div>
    </div>
  );
}

export default Cylinder;
