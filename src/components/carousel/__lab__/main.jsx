// Dev-only harness for the cylinder carousel (carousel-lab.html).
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { LazyMotion } from 'framer-motion';
import '../../../index.css';
import projects from '../../../data/projects.json';
import ProjectCylinder from '../ProjectCylinder';

const loadFeatures = () => import('../../../motion/features').then((r) => r.default);
const q = new URLSearchParams(location.search);
const list = q.get('featured') ? projects.filter((p) => p.featured) : projects;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LazyMotion features={loadFeatures}>
      <MemoryRouter>
        <main className="min-h-screen bg-surface">
          <div className="mx-auto max-w-[1320px] px-4 py-20 sm:px-8 lg:px-12">
            <ProjectCylinder projects={list} title={q.get('notitle') ? undefined : 'Projects'} initialView={q.get('view') || undefined} />
          </div>
        </main>
      </MemoryRouter>
    </LazyMotion>
  </React.StrictMode>,
);
