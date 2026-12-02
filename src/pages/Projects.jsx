import { useMemo, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import SEO from '../components/SEO';
import { Wrap } from '../components/ui/Section';
import ProjectCylinder from '../components/carousel/ProjectCylinder';
import ProjectCard from '../components/ProjectCard';
import FilterBar from '../components/FilterBar';
import { dur, ease } from '../motion/tokens';
import projects from '../data/projects.json';

// Featured work first (the full write-ups), then newest.
const all = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || b.year - a.year);

const featured = all.filter((p) => p.featured).length >= 4 ? all.filter((p) => p.featured) : all;

// Real statuses, grouped only where the words mean the same stage.
const STAGES = [
  { value: 'building', label: 'In development', match: (s) => /development|prototype/i.test(s) },
  { value: 'research', label: 'Research', match: (s) => /^research$|submitted|preparation/i.test(s) },
  { value: 'done', label: 'Completed', match: (s) => /completed/i.test(s) },
];

function options(list, key) {
  const counts = new Map();
  list.forEach((p) => counts.set(p[key], (counts.get(p[key]) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export default function Projects() {
  const reduce = useReducedMotion();
  const [category, setCategory] = useState('all');
  const [stage, setStage] = useState('all');

  const byCategory = useMemo(() => (category === 'all' ? all : all.filter((p) => p.category === category)), [category]);

  const categoryOptions = [
    { value: 'all', label: 'All', count: all.length },
    ...options(all, 'category').map(([c, n]) => ({ value: c, label: c, count: n })),
  ];
  const stageOptions = [
    { value: 'all', label: 'Any stage', count: byCategory.length },
    ...STAGES.map((s) => ({ ...s, count: byCategory.filter((p) => s.match(p.status)).length })).filter((s) => s.count > 0),
  ];
  const activeStage = stageOptions.some((o) => o.value === stage) ? stage : 'all';
  const stageRule = STAGES.find((x) => x.value === activeStage);
  const shown = stageRule ? byCategory.filter((p) => stageRule.match(p.status)) : byCategory;

  return (
    <>
      <SEO
        title="Projects"
        description={`${all.length} research and engineering projects by Ashim Shrestha: reinforcement learning, computer vision, graph learning and environmental AI.`}
      />

      <Wrap className="pt-32 sm:pt-40">
        <h1 className="font-display text-[clamp(2.8rem,7.5vw,6rem)] font-[700] leading-[0.92] tracking-[-0.04em] text-text-primary">
          Projects
        </h1>
        <p className="mt-6 max-w-[52ch] text-[clamp(1.05rem,1.4vw,1.25rem)] leading-[1.55] text-text-secondary">
          {all.length} projects, from papers under review to systems running on real hardware. Each one starts from a
          research question.
        </p>
      </Wrap>

      <section aria-labelledby="showcase-title" className="relative hidden overflow-x-clip pt-20 lg:block">
        <Wrap>
          <h2 id="showcase-title" className="sr-only">Featured projects</h2>
          <ProjectCylinder projects={featured} />
        </Wrap>
      </section>

      <section aria-labelledby="index-title" className="py-20 sm:py-28">
        <Wrap>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="index-title"
              className="font-display text-[clamp(2rem,4.2vw,3.6rem)] font-[650] leading-[1] tracking-[-0.035em] text-text-primary"
            >
              Every project
            </h2>
            <p aria-live="polite" className="font-mono text-[14px] text-text-tertiary tabular">
              Showing {shown.length} of {all.length}
            </p>
          </div>

          <div className="mt-8 space-y-3 border-y border-border py-5">
            <FilterBar label="Filter by field" options={categoryOptions} value={category} onChange={setCategory} layoutId="filter-category" />
            <FilterBar label="Filter by stage" options={stageOptions} value={activeStage} onChange={setStage} layoutId="filter-stage" />
          </div>

          <ul className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((p) => (
                <m.li
                  key={p.slug}
                  layout={reduce ? false : 'position'}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: dur.fast, ease: ease.out } }}
                  transition={{ layout: { duration: dur.base, ease: ease.out }, opacity: { duration: dur.base, ease: ease.out }, scale: { duration: dur.base, ease: ease.out } }}
                >
                  <ProjectCard project={p} />
                </m.li>
              ))}
            </AnimatePresence>
          </ul>

          {shown.length === 0 && (
            <p className="mt-12 text-text-secondary">
              No projects match both filters.{' '}
              <button type="button" onClick={() => { setCategory('all'); setStage('all'); }} className="link-underline min-h-11 font-medium text-text-primary">
                Clear filters
              </button>
            </p>
          )}
        </Wrap>
      </section>
    </>
  );
}
