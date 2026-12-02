import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import SEO from '../components/SEO';
import PageHeader from '../components/read/PageHeader';
import StatusChip from '../components/read/StatusChip';
import { Wrap } from '../components/ui/Section';
import { noteBySlug, projectBySlug, pubsForArea, resolve, scrollToId } from '../components/read/util';
import research from '../data/research.json';

const areas = research.map((area) => ({
  ...area,
  projects: resolve(area.associatedProjects, projectBySlug),
  notes: resolve(area.associatedNotes, noteBySlug),
  papers: pubsForArea(area.title),
}));

function WorkGroup({ label, items }) {
  if (!items.length) return null;
  return (
    <div className="grid gap-x-6 border-t border-border py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <dt className="pt-3 text-[13px] font-medium text-text-tertiary">{label}</dt>
      <dd>
        <ul>
          {items.map((it) => (
            <li key={it.to}>
              <Link to={it.to} className="read-link py-1.5 text-[1rem] leading-[1.4]">
                <span className="link-underline">{it.title}</span>
                <ArrowRight size={15} strokeWidth={2} aria-hidden />
              </Link>
              {it.status && (
                <div className="pb-2">
                  <StatusChip status={it.status} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </dd>
    </div>
  );
}

export default function Research() {
  const [params] = useSearchParams();
  const reduce = useReducedMotion();
  const target = params.get('a');

  useEffect(() => {
    if (target) requestAnimationFrame(() => scrollToId(`area-${target}`, reduce));
  }, [target, reduce]);

  return (
    <>
      <SEO
        title="Research"
        description="Research areas of Ashim Shrestha: reinforcement learning, graph neural networks, computer vision and environmental intelligence, with the projects, papers and notes behind each."
      />

      <PageHeader
        title="Research"
        intro={`${(['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'][areas.length] ?? areas.length)} areas I work in, each listed with the projects, papers and notes that come out of it.`}
      />

      <Wrap className="pb-8">
        <ol>
          {areas.map((area) => {
            const empty = !area.projects.length && !area.papers.length && !area.notes.length;
            return (
              <li
                key={area.id}
                id={`area-${area.id}`}
                aria-labelledby={`area-${area.id}-title`}
                className="grid scroll-mt-28 gap-6 border-b border-border py-12 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"
              >
                <h2
                  id={`area-${area.id}-title`}
                  className="font-display max-w-[12ch] text-[clamp(2rem,4.2vw,3.4rem)] font-[660] leading-[0.98] tracking-[-0.035em] text-text-primary"
                >
                  {area.title}
                </h2>
                <div className="min-w-0">
                  <p className="max-w-[58ch] text-pretty text-[1.0625rem] leading-[1.7] text-text-secondary sm:text-[1.125rem]">
                    {area.description}
                  </p>
                  {empty ? (
                    <p className="mt-6 text-[15px] text-text-tertiary">No public write-up yet.</p>
                  ) : (
                    <dl className="mt-8 border-b border-border">
                      <WorkGroup
                        label="Projects"
                        items={area.projects.map((p) => ({ to: `/projects/${p.slug}`, title: p.title }))}
                      />
                      <WorkGroup
                        label="Papers"
                        items={area.papers.map((p) => ({ to: `/publications?p=${p.id}`, title: p.title, status: p.status }))}
                      />
                      <WorkGroup
                        label="Notes"
                        items={area.notes.map((n) => ({ to: `/notes/${n.slug}`, title: n.title }))}
                      />
                    </dl>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </Wrap>
    </>
  );
}
