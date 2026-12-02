// <ProjectVisual project={project} className="" priority={false} alt="" />
// Fills its parent box. A real photograph when the project's heroImage exists
// in public/; otherwise a static figure drawn from the project's own subject.
import { memo, useMemo } from 'react';
import { hasImage, imageProps, isDiagram } from './existingImages';
import { FIGURES, H, W, pickFigure, rng, seedFrom } from './generators';

export { hasImage, projectImages, EXISTING_IMAGES } from './existingImages';

// Figures with one centred subject are never cropped; field-like figures fill the box.
const CONTAIN = new Set(['mesh', 'loop', 'glyphs', 'dag']);

const GROUND = {
  backgroundColor: 'var(--color-surface-alt)',
  backgroundImage:
    'radial-gradient(80% 85% at 50% 100%, rgb(var(--horizon) / var(--horizon-strength)), transparent 72%), radial-gradient(rgb(var(--particle) / 0.09) 0.9px, transparent 1.3px)',
  backgroundSize: '100% 100%, 20px 20px',
  backgroundPosition: 'center, center',
};

function Figure({ project }) {
  const [kind, body] = useMemo(() => {
    const [k, opts = {}] = pickFigure(project);
    const Draw = FIGURES[k];
    return [k, <Draw key={project.slug} r={rng(seedFrom(project.slug))} {...opts} />];
  }, [project]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={CONTAIN.has(kind) ? 'xMidYMid meet' : 'xMidYMid slice'}
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      {body}
    </svg>
  );
}

const SIZES_HERO = '(max-width: 768px) 92vw, 520px';
const SIZES_CARD = '(max-width: 768px) 92vw, 440px';

// fit: 'cover' (default) crops to fill; 'auto' shows posters/diagrams whole on the ground.
function ProjectVisual({ project, className = '', priority = false, alt = '', fit = 'cover' }) {
  if (hasImage(project?.heroImage)) {
    if (fit === 'auto' && isDiagram(project.heroImage)) {
      return (
        <div style={GROUND} className={`flex h-full w-full items-center justify-center p-6 pb-24 sm:p-10 sm:pb-28 ${className}`}>
          <img
            {...imageProps(project.heroImage, SIZES_HERO)}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            fetchpriority={priority ? 'high' : undefined}
            decoding="async"
            className="max-h-full max-w-full rounded-xl object-contain shadow-[0_24px_48px_-24px_rgb(0_0_0/0.5)]"
          />
        </div>
      );
    }
    return (
      <img
            {...imageProps(project.heroImage, SIZES_CARD)}
            alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchpriority={priority ? 'high' : undefined}
        decoding="async"
        className={`block h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <div style={GROUND} className={`h-full w-full overflow-hidden ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      <Figure project={project} />
    </div>
  );
}

export default memo(ProjectVisual);
