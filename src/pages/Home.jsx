import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SEO from '../components/SEO';
import Hero from '../components/home/Hero';
import Section, { Wrap } from '../components/ui/Section';
// The carousel sits below the fold: its code and first render stay off the
// critical path, and its box is reserved so nothing shifts when it arrives.
const ProjectCylinder = lazy(() => import('../components/carousel/ProjectCylinder'));
import TimelineItem from '../components/TimelineItem';
import site from '../data/site.json';
import research from '../data/research.json';
import projects from '../data/projects.json';
import timeline from '../data/timeline.json';
import news from '../data/news.json';

const featured = projects.filter((p) => p.featured);

// News and timeline describe some of the same events; keep the news wording
// (it carries the link) and drop a timeline entry from the same month that
// names the same thing.
const STOP = new Set(['research', 'design', 'project', 'joined', 'started', 'founded', 'awarded']);
const words = (s) => new Set(s.toLowerCase().match(/[a-z0-9]{4,}/g)?.filter((w) => !STOP.has(w)) ?? []);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const recent = (() => {
  const fromNews = news.map((n) => ({ date: n.date, title: n.title, description: n.description, kind: n.category, link: n.link }));
  const fromTimeline = timeline
    .filter((t) => {
      const tw = words(t.title);
      return !news.some((n) => n.date.slice(0, 7) === t.date.slice(0, 7) && [...words(n.title)].some((w) => tw.has(w)));
    })
    .map((t) => ({ date: t.date, title: t.title, description: t.description, kind: cap(t.type), link: null }));
  return [...fromNews, ...fromTimeline].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
})();

function TextLink({ to, children }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-text-primary"
    >
      <span className="link-underline">{children}</span>
      <ArrowRight size={16} aria-hidden className="text-accent transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-[3px]" />
    </Link>
  );
}

export default function Home() {
  return (
    <div className="relative w-full">
      <SEO description={site.shortBio} />
      <Hero />

      {/* Research areas, set as an index of large type rather than a card grid */}
      <section aria-labelledby="focus-title" className="cv-auto relative py-20 sm:py-28">
        <Wrap className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2
              id="focus-title"
              className="font-display text-[clamp(2rem,4.2vw,3.6rem)] font-[650] leading-[1] tracking-[-0.035em] text-text-primary"
            >
              Research focus
            </h2>
            <p className="mt-5 max-w-[34ch] text-[16px] leading-[1.6] text-text-secondary">
              The {research.length} areas my papers, projects and notes come from.
            </p>
            <div className="mt-4">
              <TextLink to="/research">See research areas</TextLink>
            </div>
          </div>

          <ul className="border-b border-border">
            {research.map((area) => (
              <li key={area.id}>
                <Link
                  to={`/research?a=${area.id}`}
                  className="group grid gap-x-8 gap-y-2 border-t border-border py-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_auto] sm:items-baseline sm:py-8"
                >
                  <h3 className="font-display text-[clamp(1.5rem,2.6vw,2.15rem)] font-[620] leading-[1.05] tracking-[-0.03em] text-text-primary transition-colors duration-200 group-hover:text-accent">
                    {area.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-text-secondary">{area.description}</p>
                  <ArrowRight
                    size={20}
                    aria-hidden
                    className="hidden text-text-tertiary transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:translate-x-[3px] group-hover:text-accent sm:block"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Wrap>
      </section>

      {/* Selected work: the carousel carries this section */}
      <section aria-label="Selected work" className="cv-auto relative overflow-x-clip py-20 sm:py-28">
        <Wrap>
          <Suspense fallback={<div className="min-h-[560px]" aria-busy="true" />}>
            <ProjectCylinder projects={featured} title="Selected work" />
          </Suspense>
          <div className="mt-8 flex justify-end">
            <TextLink to="/projects">See all {projects.length} projects</TextLink>
          </div>
        </Wrap>
      </section>

      {/* One chronology: news and milestones together */}
      <Section
        className="cv-auto"
        title="News and milestones"
        action={<TextLink to="/cv">Open the CV</TextLink>}
      >
        <ol className="border-b border-border">
          {recent.map((item) => (
            <TimelineItem key={`${item.date}-${item.title}`} item={item} />
          ))}
        </ol>
      </Section>
    </div>
  );
}
