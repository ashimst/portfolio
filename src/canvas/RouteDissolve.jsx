/*
  Route dissolve: the outgoing page's main heading turns to dust while the
  page exits. Integration in src/layout/Layout.jsx (two additions, nothing else changes):

    import { useRouteDissolve } from '../canvas/RouteDissolve';

    export default function Layout() {
      ...
      const { onExit } = useRouteDissolve();
      ...
          <m.main
            ...existing props...
            onAnimationStart={(def) => { if (def === 'exit') onExit(); }}
          >

  Do not await it: the particles live on a fixed overlay outside <main>, so
  they keep drifting (≤ 900 ms) while AnimatePresence swaps pages on its own
  340 ms clock. onExit(root?) also returns a Promise if you ever want to.
*/
import { useCallback, useEffect, useRef } from 'react';
import { disintegrate, cancelParticles } from './disintegrate';

export function dissolveHeading(root) {
  const scope = root || document;
  const h1 = scope.querySelector(root ? 'h1' : 'main h1');
  if (!h1) return Promise.resolve();
  const r = h1.getBoundingClientRect();
  // only when the heading is actually on screen; otherwise there is nothing to see
  if (r.bottom <= 0 || r.top >= window.innerHeight || !r.width) return Promise.resolve();
  return disintegrate(h1, { duration: 720 });
}

export function useRouteDissolve() {
  const busy = useRef(false);
  const onExit = useCallback((root) => {
    if (busy.current) return Promise.resolve();
    busy.current = true;
    return dissolveHeading(root).finally(() => { busy.current = false; });
  }, []);
  useEffect(() => cancelParticles, []);
  return { onExit };
}

export default useRouteDissolve;
export { cancelParticles, reveal } from './disintegrate';
