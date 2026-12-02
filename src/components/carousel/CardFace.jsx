import { m } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import ProjectVisual from '../visuals/ProjectVisual';

// Shared face for the cylinder and the grid: visual on top, then title,
// year · status, and a short description. The link wrapper lives outside.
export default function CardFace({ project, variant = 'cylinder', front = false, layoutId }) {
  const live = /active/i.test(project.status ?? '');
  const visual = <ProjectVisual project={project} priority={front} />;

  return (
    <>
      <div className={`cyl-visual ${variant === 'grid' ? 'cyl-visual--grid' : ''}`}>
        {layoutId ? (
          <m.div layoutId={layoutId} className="absolute inset-0">
            {visual}
          </m.div>
        ) : (
          visual
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 px-[18px] pb-[18px] pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-display text-[1.32rem] font-[660] leading-[1.06] tracking-[-0.03em] text-text-primary">
            {project.title}
          </h3>
          <ArrowUpRight
            aria-hidden
            size={18}
            strokeWidth={2}
            className={`cyl-arrow mt-0.5 shrink-0 text-accent ${front || variant === 'grid' ? '' : 'opacity-0'}`}
          />
        </div>
        <p className="flex items-center gap-2 font-mono text-[11.5px] leading-none tracking-[0.01em] text-text-tertiary tabular">
          {live && <span aria-hidden className="cyl-live-dot" />}
          <span>{project.year}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{project.status}</span>
        </p>
        <p className="mt-1 line-clamp-2 text-[13.5px] leading-[1.5] text-text-secondary">{project.shortDescription}</p>
      </div>
    </>
  );
}
