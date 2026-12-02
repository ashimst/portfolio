// Real image files under public/. Derived from `ls public` at build time of this
// redesign: every other image path in projects.json is an open slot the owner
// will fill later. Add a path here when its file lands in public/.
export const EXISTING_IMAGES = ['/hydroponics.jpg', '/lipinet.jpg', '/profile.jpg', '/hero.png'];

// Posters and diagrams (dense text): show whole in large frames, never cropped.
export const DIAGRAM_IMAGES = new Set(['/hydroponics.jpg', '/lipinet.jpg']);
export const isDiagram = (path) => DIAGRAM_IMAGES.has(path);

// Intrinsic sizes + WebP variants (public/img/), so every <img> reserves its box
// and the browser picks the smallest file that covers the rendered width.
const META = {
  '/hydroponics.jpg': { width: 413, height: 821, srcSet: '/img/hydroponics-360.webp 360w, /img/hydroponics.webp 413w' },
  '/lipinet.jpg': { width: 493, height: 788, srcSet: '/img/lipinet-360.webp 360w, /img/lipinet.webp 493w' },
};

export function imageProps(path, sizes = '(max-width: 768px) 92vw, 440px') {
  const m = META[path];
  if (!m) return { src: path };
  return { src: path, width: m.width, height: m.height, srcSet: m.srcSet, sizes };
}

const set = new Set(EXISTING_IMAGES);

export const hasImage = (path) => !!path && set.has(path);

// Gallery entries are either a path string or { image, caption }.
export function projectImages(project) {
  const raw = project?.gallery ?? [];
  const seen = new Set();
  const out = [];
  for (const entry of raw) {
    const src = typeof entry === 'string' ? entry : entry?.image;
    if (!hasImage(src) || seen.has(src)) continue;
    seen.add(src);
    out.push({ src, caption: typeof entry === 'string' ? '' : entry.caption ?? '' });
  }
  return out;
}
