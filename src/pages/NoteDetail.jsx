import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import SEO from '../components/SEO';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { Wrap } from '../components/ui/Section';
import { formatDay, notesByDate, readingMinutes, scrollToId, stripLeadingTitle } from '../components/read/util';
import research from '../data/research.json';

function useHeadings(ref, key) {
  const [headings, setHeadings] = useState([]);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    setHeadings(
      [...root.querySelectorAll('h2[id], h3[id]')].map((h) => ({
        id: h.id,
        depth: Number(h.tagName[1]),
        text: h.textContent.trim(),
      })),
    );
  }, [ref, key]);
  return headings;
}

function useActiveHeading(headings) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!headings.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      let current = headings[0].id;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top < 160) current = h.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [headings]);
  return active;
}

function Contents({ slug, headings, active, onJump }) {
  if (headings.length < 2) return null;
  return (
    <nav aria-label="Contents" className="glass sticky top-28 max-h-[calc(100svh-9rem)] overflow-y-auto rounded-[var(--radius-glass)] p-5">
      <p className="font-display mb-3 text-[15px] font-[620] tracking-[-0.01em] text-text-primary">Contents</p>
      <ol>
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#/notes/${slug}?h=${encodeURIComponent(h.id)}`}
              data-depth={h.depth}
              aria-current={active === h.id ? 'true' : undefined}
              className="toc-link"
              onClick={(e) => {
                e.preventDefault();
                onJump(h.id);
              }}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Pager({ prev, next }) {
  if (!prev && !next) return null;
  const item = (note, label, dir) =>
    note ? (
      <Link
        to={`/notes/${note.slug}`}
        className={`read-row group flex min-h-[44px] flex-col gap-2 py-8 ${dir === 'next' ? 'sm:items-end sm:text-right' : ''}`}
      >
        <span className="inline-flex items-center gap-2 text-[14px] text-text-tertiary">
          {dir === 'prev' && <ArrowLeft size={15} strokeWidth={1.8} aria-hidden className="text-accent transition-transform duration-200 group-hover:-translate-x-[3px]" />}
          {label}
          {dir === 'next' && <ArrowRight size={15} strokeWidth={1.8} aria-hidden className="text-accent transition-transform duration-200 group-hover:translate-x-[3px]" />}
        </span>
        <span className="font-display max-w-[28ch] text-[clamp(1.2rem,2vw,1.5rem)] font-[630] leading-[1.15] tracking-[-0.02em] text-text-primary">
          <span className="link-underline">{note.title}</span>
        </span>
      </Link>
    ) : (
      <span />
    );
  return (
    <nav aria-label="More notes" className="mt-20 grid border-t border-border sm:grid-cols-2 sm:gap-10">
      {item(prev, 'Newer note', 'prev')}
      {item(next, 'Older note', 'next')}
    </nav>
  );
}

export default function NoteDetail() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const bodyRef = useRef(null);

  const index = notesByDate.findIndex((n) => n.slug === slug);
  const note = notesByDate[index];
  const headings = useHeadings(bodyRef, slug);
  const active = useActiveHeading(headings);
  const sectionParam = params.get('h');

  useEffect(() => {
    if (sectionParam) requestAnimationFrame(() => scrollToId(sectionParam, true));
    // only on arrival: later jumps scroll themselves
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!note) {
    return (
      <Wrap className="pt-40 pb-24">
        <SEO title="Note not found" description="This note does not exist or has moved." />
        <h1 className="font-display text-[clamp(2.4rem,6vw,4rem)] font-[680] leading-[0.95] tracking-[-0.04em] text-text-primary">
          Note not found
        </h1>
        <p className="mt-5 max-w-[50ch] text-[1.0625rem] text-text-secondary">There is no note at this address. It may have been renamed.</p>
        <Link to="/notes" className="read-link mt-6">
          <ArrowLeft size={15} strokeWidth={2} aria-hidden />
          <span className="link-underline">See all notes</span>
        </Link>
      </Wrap>
    );
  }

  const areas = research.filter((a) => a.associatedNotes?.includes(note.slug));
  const minutes = readingMinutes(note.content);
  const jump = (id) => {
    scrollToId(id, reduce);
    navigate({ search: `?h=${encodeURIComponent(id)}` }, { replace: true, preventScrollReset: true });
  };

  return (
    <>
      <SEO title={note.title} description={note.description} />

      <div className="relative isolate">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem]"
        style={{ background: 'radial-gradient(45% 60% at 85% 0%, rgb(var(--horizon) / calc(var(--horizon-strength) * 0.45)), transparent 70%)' }}
      />

      <Wrap className="pt-28 pb-8 sm:pt-36">
        <Link to="/notes" className="read-link -ml-0.5 text-[15px] text-text-secondary">
          <ArrowLeft size={15} strokeWidth={2} aria-hidden />
          <span className="link-underline">All notes</span>
        </Link>

        <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <article className="min-w-0">
            <header className="max-w-[46rem]">
              <h1 className="font-display text-[clamp(2.4rem,5.6vw,4.6rem)] font-[680] leading-[0.98] tracking-[-0.035em] text-text-primary">
                {note.title}
              </h1>
              <p className="mt-6 max-w-[58ch] text-pretty text-[clamp(1.1rem,1.5vw,1.3rem)] leading-[1.55] text-text-secondary">
                {note.description}
              </p>
              <dl className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-4 text-[14px] text-text-tertiary">
                <div className="flex gap-2">
                  <dt className="sr-only">Published</dt>
                  <dd className="font-mono tabular">
                    <time dateTime={note.date}>{formatDay(note.date)}</time>
                  </dd>
                </div>
                <div className="flex gap-2">
                  <dt className="sr-only">Reading time</dt>
                  <dd className="font-mono tabular">{minutes} min read</dd>
                </div>
                {note.tags?.length > 0 && (
                  <div className="flex gap-2">
                    <dt className="sr-only">Tags</dt>
                    <dd>{note.tags.join(' · ')}</dd>
                  </div>
                )}
              </dl>
            </header>

            <div ref={bodyRef} className="mt-10 sm:mt-12">
              <MarkdownRenderer content={stripLeadingTitle(note.content)} />
            </div>

            {areas.length > 0 && (
              <p className="mt-14 max-w-[70ch] border-t border-border pt-6 text-[15px] text-text-tertiary">
                Part of my research on{' '}
                {areas.map((a, i) => (
                  <span key={a.id}>
                    {i > 0 && (i === areas.length - 1 ? ' and ' : ', ')}
                    <Link to={`/research?a=${a.id}`} className="text-text-primary underline decoration-accent decoration-1 underline-offset-[3px]">
                      {a.title.toLowerCase()}
                    </Link>
                  </span>
                ))}
                .
              </p>
            )}

            <Pager prev={notesByDate[index - 1]} next={notesByDate[index + 1]} />
          </article>

          <aside className="hidden lg:block">
            <Contents slug={note.slug} headings={headings} active={active} onJump={jump} />
          </aside>
        </div>
      </Wrap>
      </div>
    </>
  );
}
