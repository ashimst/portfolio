import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import SEO from '../components/SEO';
import Button from '../components/ui/Button';
import PageHeader from '../components/read/PageHeader';
import StatusChip from '../components/read/StatusChip';
import CopyButton from '../components/read/CopyButton';
import { Wrap } from '../components/ui/Section';
import { authorList, buildCitation, projectBySlug, scrollToId } from '../components/read/util';
import { dur, ease } from '../motion/tokens';
import { isRealLink } from '../utils/links';
import publications from '../data/publications.json';
import site from '../data/site.json';

const sorted = [...publications].sort((a, b) => (b.year || 0) - (a.year || 0));
const statuses = [...new Set(sorted.map((p) => p.status).filter(Boolean))];
const count = (s) => sorted.filter((p) => p.status === s).length;
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const word = (n, lower) => {
  const w = WORDS[n] ?? String(n);
  return lower ? w.toLowerCase() : w;
};

function introLine() {
  const venue = (st) => sorted.find((p) => p.status === st && p.venue)?.venue;
  const parts = statuses.map((st, i) => {
    const n = count(st);
    const noun = i === 0 ? (n === 1 ? ' paper' : ' papers') : '';
    const where = st === 'Submitted' && venue(st) ? ` to ${venue(st)}` : '';
    return `${word(n, i > 0)}${noun} ${st.toLowerCase()}${where}`;
  });
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  const anyPublished = sorted.some((p) => ['published', 'accepted'].includes(p.status?.toLowerCase()));
  return `${list}.${anyPublished ? '' : ' None is published yet.'}`;
}

function Authors({ authors }) {
  const { named, more } = authorList(authors);
  if (!named.length) return null;
  return (
    <p className="text-[15px] text-text-secondary">
      {named.map((a, i) => (
        <span key={a}>
          {i > 0 && ', '}
          <span className={a === site.name ? 'font-[560] text-text-primary' : ''}>{a}</span>
        </span>
      ))}
      {more && <span>, et al.</span>}
    </p>
  );
}

function Publication({ pub, open, onToggle }) {
  const reduce = useReducedMotion();
  const panelId = useId();
  const project = pub.project ? projectBySlug.get(pub.project) : null;
  const links = [
    ['Read PDF', pub.pdf],
    ['See code', pub.code],
    ['See poster', pub.poster],
    ['See slides', pub.slides],
  ].filter(([, url]) => isRealLink(url));

  return (
    <li id={`pub-${pub.id}`} className="grid scroll-mt-28 gap-4 border-b border-border py-10 sm:py-12 lg:grid-cols-[9rem_minmax(0,1fr)] lg:gap-12">
      <p className="font-mono tabular text-sm text-text-tertiary lg:pt-2">{pub.year}</p>

      <article className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-text-tertiary">
          <StatusChip status={pub.status} />
          {pub.venue && <span className="text-text-secondary">{pub.venue}</span>}
          {pub.type && <span>{pub.type}</span>}
        </div>

        <h2 className="font-display mt-4 max-w-[34ch] text-[clamp(1.45rem,2.5vw,2.1rem)] font-[630] leading-[1.1] tracking-[-0.025em] text-text-primary">
          {pub.title}
        </h2>

        <div className="mt-3">
          <Authors authors={pub.authors} />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {pub.abstract && (
            <button type="button" className="pill-btn" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
              {open ? 'Hide abstract' : 'Read abstract'}
              <ChevronDown
                size={15}
                strokeWidth={1.8}
                aria-hidden
                className="transition-transform duration-200 ease-[var(--ease-out)]"
                style={{ transform: open ? 'rotate(180deg)' : 'none' }}
              />
            </button>
          )}
          <CopyButton getText={() => buildCitation(pub)} label={pub.bibtex ? 'Copy BibTeX' : 'Copy citation'} />
          {project && (
            <Link to={`/projects/${project.slug}`} className="pill-btn">
              See the project
              <ArrowRight size={15} strokeWidth={1.8} data-nudge aria-hidden />
            </Link>
          )}
          {links.map(([label, url]) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="pill-btn">
              {label}
              <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden />
            </a>
          ))}
        </div>

        <AnimatePresence initial={false}>
          {open && pub.abstract && (
            <m.div
              id={panelId}
              key="abstract"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: reduce ? 0 : dur.base, ease: ease.out }}
              className="overflow-hidden"
            >
              <p className="max-w-[68ch] pt-6 text-pretty text-[1.0625rem] leading-[1.75] text-text-secondary">{pub.abstract}</p>
              {pub.keywords?.length > 0 && (
                <p className="mt-4 max-w-[68ch] text-[14px] leading-[1.6] text-text-tertiary">
                  Keywords: {pub.keywords.join(', ')}
                </p>
              )}
            </m.div>
          )}
        </AnimatePresence>
      </article>
    </li>
  );
}

export default function Publications() {
  const [params] = useSearchParams();
  const reduce = useReducedMotion();
  const target = params.get('p');
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(() => new Set(target ? [target] : []));

  useEffect(() => {
    if (!target) return;
    setOpen((s) => new Set(s).add(target));
    setFilter('All');
    requestAnimationFrame(() => scrollToId(`pub-${target}`, reduce));
  }, [target, reduce]);

  const shown = useMemo(() => (filter === 'All' ? sorted : sorted.filter((p) => p.status === filter)), [filter]);

  const toggle = (id) =>
    setOpen((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <>
      <SEO
        title="Publications"
        description="Papers by Ashim Shrestha with their real status: submitted or in preparation. Abstracts and citations for each."
      />

      <PageHeader title="Publications" intro={introLine()}>
        {isRealLink(site.googleScholar) && (
          <Button href={site.googleScholar} variant="glass" target="_blank" rel="noopener noreferrer">
            Open Google Scholar
            <ArrowUpRight size={17} strokeWidth={1.8} aria-hidden />
          </Button>
        )}
      </PageHeader>

      <Wrap className="pb-8">
        {statuses.length > 1 && (
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2 pt-10 sm:pt-12">
            {['All', ...statuses].map((s) => (
              <button key={s} type="button" className="pill-btn" aria-pressed={filter === s} onClick={() => setFilter(s)}>
                {s}
                <span className="pill-btn__count">{s === 'All' ? sorted.length : count(s)}</span>
              </button>
            ))}
          </div>
        )}

        <ol className="mt-4">
          {shown.map((pub) => (
            <Publication key={pub.id} pub={pub} open={open.has(pub.id)} onToggle={() => toggle(pub.id)} />
          ))}
        </ol>
      </Wrap>
    </>
  );
}
