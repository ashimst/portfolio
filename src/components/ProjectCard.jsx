import { Link } from 'react-router-dom';
import ProjectVisual from './visuals/ProjectVisual';
import StatusBadge from './StatusBadge';

// The work leads: the figure or photograph is the card; type sits under it, no box.
export default function ProjectCard({ project, className = '' }) {
  return (
    <Link
      to={`/projects/${project.slug}`}
      className={`group block rounded-[16px] transition-transform duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 ${className}`}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] border border-border bg-surface-alt">
        <div className="h-full w-full transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]">
          <ProjectVisual project={project} />
        </div>
        {/* solid chip: blurred glass over a white poster drops the label to ~1.5:1 */}
        <span className="absolute bottom-3 left-3 rounded-full border border-border bg-surface/95 shadow-sm">
          <StatusBadge status={project.status} className="!border-0 !bg-transparent !text-text-primary" />
        </span>
      </div>
      <div className="px-1 pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-[1.4rem] font-[650] leading-[1.1] tracking-[-0.025em] text-text-primary">
            {project.title}
          </h3>
          <span className="shrink-0 font-mono text-[13px] text-text-tertiary tabular">{project.year}</span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-[1.5] text-text-secondary">{project.subtitle}</p>
        <p className="mt-2 text-[13px] text-text-tertiary">{project.category}</p>
      </div>
    </Link>
  );
}
