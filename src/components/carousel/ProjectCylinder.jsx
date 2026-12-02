// <ProjectCylinder projects={projects} title="Featured work" />
// A CSS 3D cylinder of glass faces on capable desktops, a flat grid on phones,
// under reduced motion and without 3D support. A glass pill swaps the two.
// Cards link to /projects/:slug. It never rotates on its own.
// Optional initialView ('cylinder' | 'grid') overrides the automatic default.
import { useId, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ChevronLeft, ChevronRight, LayoutGrid, Rotate3d } from 'lucide-react';
import Glass from '../ui/Glass';
import Cylinder from './Cylinder';
import ProjectGrid from './ProjectGrid';
import useViewMode from './useViewMode';
import { dur, ease } from '../../motion/tokens';
import './carousel.css';

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: dur.base, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: dur.fast, ease: ease.out } },
};

export default function ProjectCylinder({ projects = [], title, initialView, className = '' }) {
  const { can3d, defaultMode } = useViewMode();
  const [choice, setChoice] = useState(initialView ?? null);
  const mode = can3d ? choice ?? defaultMode : 'grid';
  const [active, setActive] = useState(0);
  const cylinder = useRef(null);
  const headingId = useId();
  const n = projects.length;

  if (!n) return null;

  const label = title || 'Projects';
  const pad = (v) => String(v).padStart(2, '0');

  return (
    <div className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        {title && (
          <h2
            id={headingId}
            className="font-display text-[clamp(2.1rem,4.4vw,3.5rem)] font-[680] leading-[0.95] tracking-[-0.035em] text-text-primary"
          >
            {title}
          </h2>
        )}

        <Glass radius="pill" className="ml-auto flex h-12 items-center gap-0.5 p-[2px]">
          {mode === 'cylinder' && (
            <>
              <button type="button" className="cyl-pill-btn w-11" aria-label="Previous project" onClick={() => cylinder.current?.step(-1)}>
                <ChevronLeft size={18} aria-hidden />
              </button>
              <span aria-hidden className="min-w-[4.6ch] text-center font-mono text-[12.5px] text-text-secondary tabular">
                {pad(active + 1)}
                <span className="text-text-tertiary"> / {pad(n)}</span>
              </span>
              <button type="button" className="cyl-pill-btn w-11" aria-label="Next project" onClick={() => cylinder.current?.step(1)}>
                <ChevronRight size={18} aria-hidden />
              </button>
              <span aria-hidden className="mx-1 h-5 w-px bg-[var(--glass-border)]" />
            </>
          )}
          {can3d && (
            <button
              type="button"
              className="cyl-pill-btn gap-2 px-4 text-[0.9rem] font-[550]"
              onClick={() => setChoice(mode === 'cylinder' ? 'grid' : 'cylinder')}
            >
              {mode === 'cylinder' ? <LayoutGrid size={16} aria-hidden /> : <Rotate3d size={16} aria-hidden />}
              {mode === 'cylinder' ? 'View as grid' : 'View as cylinder'}
            </button>
          )}
        </Glass>
      </div>

      <div className={`relative ${mode === 'cylinder' ? 'mt-4 md:mt-2' : 'mt-8 md:mt-10'}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          {mode === 'cylinder' ? (
            <m.div key="cylinder" {...fade}>
              <Cylinder ref={cylinder} projects={projects} label={label} onActiveChange={setActive} />
            </m.div>
          ) : (
            <m.div key="grid" {...fade} role="region" aria-label={label}>
              <ProjectGrid projects={projects} />
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
