import { useEffect, useMemo, useState } from 'react';

// The grid is the default on phones, under reduced motion, and wherever CSS 3D
// is missing. Everywhere else the cylinder leads.
const GRID_QUERY = '(max-width: 767px), (prefers-reduced-motion: reduce)';

function matches(query) {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia(query).matches;
}

export default function useViewMode() {
  const can3d = useMemo(
    () => typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('transform-style', 'preserve-3d'),
    [],
  );
  const [prefersGrid, setPrefersGrid] = useState(() => matches(GRID_QUERY));

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(GRID_QUERY);
    const sync = () => setPrefersGrid(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return { can3d, defaultMode: prefersGrid || !can3d ? 'grid' : 'cylinder' };
}
