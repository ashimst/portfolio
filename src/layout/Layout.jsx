import { useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, LazyMotion, MotionConfig, m, useReducedMotion } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import { dur, ease } from '../motion/tokens';

const loadFeatures = () => import('../motion/features').then((r) => r.default);

// The particle engine stays out of the entry chunk: it is fetched once the
// browser is idle, and route exits use it only once it has arrived.
let dissolveMod = null;
function preloadDissolve() {
  const load = () => import('../canvas/RouteDissolve').then((mod) => { dissolveMod = mod; });
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 3000 });
  else setTimeout(load, 1500);
}
function dissolveOutgoing() {
  dissolveMod?.dissolveHeading();
}
// An exit interrupted by returning to the same route: stop the dust, show the heading again.
// A fresh page's heading is never hidden, so the outgoing dust keeps playing.
function restoreHeading(main) {
  const h1 = main?.querySelector('h1');
  if (!h1 || h1.style.visibility !== 'hidden') return;
  dissolveMod?.cancelParticles?.();
  dissolveMod?.reveal?.(h1);
}

// Under HashRouter an href="#main" is a route; move focus instead.
function skipToMain() {
  const main = document.getElementById('main');
  main?.focus();
  main?.scrollIntoView();
}

// Route shell: the outgoing page leaves fast, the incoming page rises in.
// Opacity and transform only: a blur on all of <main> is too costly on phones. Scroll resets between the two, never mid-exit.
export default function Layout() {
  const location = useLocation();
  const outlet = useOutlet();
  const reduce = useReducedMotion();

  useEffect(() => {
    preloadDissolve();
    return () => dissolveMod?.cancelParticles?.();
  }, []);

  const variants = reduce
    ? { initial: { opacity: 0 }, enter: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 14 },
        enter: { opacity: 1, y: 0, transition: { duration: dur.page, ease: ease.out } },
        exit: { opacity: 0, y: -6, transition: { duration: dur.fast, ease: ease.out } },
      };

  return (
    <MotionConfig reducedMotion="user">
    <LazyMotion features={loadFeatures}>
      <button
        type="button"
        onClick={skipToMain}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] btn btn-primary"
      >
        Skip to content
      </button>
      <div className="min-h-screen flex flex-col bg-surface">
        <Navbar />
        <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
          <m.main
            id="main"
            tabIndex={-1}
            key={location.pathname}
            className="flex-1 outline-none"
            variants={variants}
            initial="initial"
            animate="enter"
            exit="exit"
            transition={{ duration: dur.page, ease: ease.out }}
            onAnimationStart={(def) => {
              // the outgoing page's heading turns to dust while the page leaves
              if (def === 'exit') dissolveOutgoing();
              else if (def === 'enter') restoreHeading(document.getElementById('main'));
            }}
          >
            {outlet}
          </m.main>
        </AnimatePresence>
        <Footer />
      </div>
    </LazyMotion>
    </MotionConfig>
  );
}
