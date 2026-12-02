import { lazy, Suspense, useEffect } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './layout/Layout';
import Home from './pages/Home';
import { initializeTheme } from './utils/theme';

// Home ships in the entry chunk (it is the LCP route); every other route loads on demand.
const loaders = {
  Research: () => import('./pages/Research'),
  Projects: () => import('./pages/Projects'),
  ProjectDetail: () => import('./pages/ProjectDetail'),
  Publications: () => import('./pages/Publications'),
  Notes: () => import('./pages/Notes'),
  NoteDetail: () => import('./pages/NoteDetail'),
  CV: () => import('./pages/CV'),
  Contact: () => import('./pages/Contact'),
  NotFound: () => import('./pages/NotFound'),
};
const Research = lazy(loaders.Research);
const Projects = lazy(loaders.Projects);
const ProjectDetail = lazy(loaders.ProjectDetail);
const Publications = lazy(loaders.Publications);
const Notes = lazy(loaders.Notes);
const NoteDetail = lazy(loaders.NoteDetail);
const CV = lazy(loaders.CV);
const Contact = lazy(loaders.Contact);
const NotFound = lazy(loaders.NotFound);

// Route chunks are small; fetch them once the first page is idle so a route
// transition never animates an empty Suspense fallback. The detail pages carry
// the markdown renderer (~100KB), so they load on intent: hover or focus of a link.
const LIGHT = ['Research', 'Projects', 'Publications', 'Notes', 'CV', 'Contact', 'NotFound'];
function prefetchRoutes() {
  const run = () => LIGHT.forEach((k) => loaders[k]().catch(() => {}));
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2500);

  let done = false;
  const onIntent = (e) => {
    if (done || !e.target.closest?.('a[href*="#/projects/"], a[href*="#/notes/"]')) return;
    done = true;
    loaders.ProjectDetail().catch(() => {});
    loaders.NoteDetail().catch(() => {});
    document.removeEventListener('pointerover', onIntent);
    document.removeEventListener('focusin', onIntent);
  };
  document.addEventListener('pointerover', onIntent, { passive: true });
  document.addEventListener('focusin', onIntent);
}

function PageFallback() {
  return <div className="min-h-[100svh]" aria-busy="true" />;
}

export default function App() {
  useEffect(() => {
    initializeTheme();
    prefetchRoutes();
  }, []);

  const page = (el) => <Suspense fallback={<PageFallback />}>{el}</Suspense>;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="research" element={page(<Research />)} />
          <Route path="projects" element={page(<Projects />)} />
          <Route path="projects/:slug" element={page(<ProjectDetail />)} />
          <Route path="publications" element={page(<Publications />)} />
          <Route path="notes" element={page(<Notes />)} />
          <Route path="notes/:slug" element={page(<NoteDetail />)} />
          <Route path="cv" element={page(<CV />)} />
          <Route path="contact" element={page(<Contact />)} />
          <Route path="*" element={page(<NotFound />)} />
        </Route>
      </Routes>
    </Router>
  );
}
