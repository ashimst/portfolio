import { Link } from 'react-router-dom';
import CardFace from './CardFace';

// The flat view: same faces, a solid material (fourteen blurred layers would
// blow the glass budget). No shared layoutId: the route swap waits for the
// exit and resets scroll, so a cross-route morph would start from stale coordinates.
export default function ProjectGrid({ projects }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <li key={p.slug} className="flex">
          <Link to={`/projects/${p.slug}`} className="cyl-grid-card flex w-full flex-col">
            <CardFace project={p} variant="grid" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
