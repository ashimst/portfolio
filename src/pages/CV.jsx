import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowRight, Printer } from 'lucide-react';
import SEO from '../components/SEO';
import Button from '../components/ui/Button';
import PageHeader from '../components/read/PageHeader';
import StatusChip from '../components/read/StatusChip';
import { Wrap } from '../components/ui/Section';
import { authorList, formatMonth } from '../components/read/util';
import { isRealLink } from '../utils/links';
import site from '../data/site.json';
import experience from '../data/experience.json';
import education from '../data/education.json';
import research from '../data/research.json';
import publications from '../data/publications.json';
import './cv-print.css';

const roles = [...experience].sort((a, b) => {
  const live = (e) => (e.endDate === 'Present' ? 1 : 0);
  return live(b) - live(a) || (a.startDate < b.startDate ? 1 : -1);
});

const contacts = [
  { label: 'Email', value: site.email, href: `mailto:${site.email}` },
  { label: 'Website', value: site.website?.replace(/^https?:\/\//, ''), href: site.website },
  { label: 'Google Scholar', value: 'Google Scholar', href: site.googleScholar },
  { label: 'GitHub', value: site.github?.replace(/^https?:\/\/(www\.)?/, ''), href: site.github },
  { label: 'LinkedIn', value: 'LinkedIn', href: site.linkedin },
].filter((c) => c.value && isRealLink(c.href));

const range = (start, end) => `${formatMonth(start)} – ${formatMonth(end)}`;

function CvSection({ title, children }) {
  return (
    <section className="cv-section grid gap-6 border-b border-border py-12 sm:py-14 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
      <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-[650] leading-[1] tracking-[-0.03em] text-text-primary">
        {title}
      </h2>
      <div className="min-w-0 max-w-[52rem]">{children}</div>
    </section>
  );
}

function Entry({ title, org, dates, children }) {
  return (
    <li className="cv-entry border-t border-border py-7 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <h3 className="font-display text-[1.3rem] font-[630] leading-[1.2] tracking-[-0.02em] text-text-primary">{title}</h3>
        <p className="font-mono tabular shrink-0 text-[13px] text-text-tertiary">{dates}</p>
      </div>
      <p className="mt-1 text-[15px] text-text-secondary">{org}</p>
      {children}
    </li>
  );
}

function Highlights({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="mt-4 space-y-2 text-[1rem] leading-[1.6] text-text-secondary">
      {items.map((h) => (
        <li key={h} className="relative pl-5 before:absolute before:left-0 before:top-[0.7em] before:h-[5px] before:w-[5px] before:rounded-full before:bg-accent">
          {h}
        </li>
      ))}
    </ul>
  );
}

export default function CV() {
  return (
    <div className="cv-page">
      <SEO
        title="CV"
        description="Curriculum vitae of Ashim Shrestha, AI researcher: experience, education, papers and research interests, with a PDF download."
      />

      <PageHeader
        title="Curriculum vitae"
        intro={`${site.name}, ${site.title}. ${site.affiliation}, ${site.location}.`}
        after={
          <ul className="cv-contacts mt-8 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
            {contacts.map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  data-print-url={c.href.replace(/^mailto:/, '')}
                  {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="inline-flex min-h-[44px] items-center text-text-secondary hover:text-text-primary"
                >
                  <span className="link-underline">{c.value}</span>
                </a>
              </li>
            ))}
          </ul>
        }
      >
        <Button href={site.resumeUrl} download className="cv-download">
          Download CV (PDF)
          <ArrowDownToLine size={17} strokeWidth={2} aria-hidden />
        </Button>
        <Button variant="glass" className="cv-print-btn" onClick={() => window.print()}>
          Print this page
          <Printer size={17} strokeWidth={1.8} aria-hidden />
        </Button>
      </PageHeader>

      <Wrap className="pb-8">
        <CvSection title="Research interests">
          <ul className="flex flex-wrap gap-y-0 text-[1.0625rem] leading-[1.6] text-text-secondary">
            {research.map((r, i) => (
              <li key={r.id}>
                <Link to={`/research?a=${r.id}`} className="inline-flex min-h-[44px] items-center text-text-primary">
                  <span className="link-underline">{r.title}</span>
                </Link>
                {i < research.length - 1 && <span className="mr-2 text-text-tertiary">,</span>}
              </li>
            ))}
          </ul>
        </CvSection>

        <CvSection title="Experience">
          <ol>
            {roles.map((e) => (
              <Entry key={e.id} title={e.title} org={[e.organization, e.location].filter(Boolean).join(' · ')} dates={range(e.startDate, e.endDate)}>
                {e.description && <p className="mt-3 max-w-[64ch] text-[1rem] leading-[1.65] text-text-secondary">{e.description}</p>}
                <Highlights items={e.highlights} />
              </Entry>
            ))}
          </ol>
        </CvSection>

        <CvSection title="Education">
          <ol>
            {education.map((ed) => (
              <Entry key={ed.id} title={ed.degree} org={[ed.institution, ed.location].filter(Boolean).join(' · ')} dates={range(ed.startDate, ed.endDate)}>
                {ed.description && <p className="mt-3 max-w-[64ch] text-[1rem] leading-[1.65] text-text-secondary">{ed.description}</p>}
                <dl className="mt-4 grid gap-x-6 gap-y-2 text-[15px] leading-[1.6] sm:grid-cols-[7rem_minmax(0,1fr)]">
                  {ed.gpa != null && (
                    <>
                      <dt className="text-text-tertiary">GPA</dt>
                      <dd className="font-mono tabular text-text-primary">{ed.gpa}</dd>
                    </>
                  )}
                  {ed.coursework?.length > 0 && (
                    <>
                      <dt className="text-text-tertiary">Coursework</dt>
                      <dd className="text-text-secondary">{ed.coursework.join(', ')}</dd>
                    </>
                  )}
                </dl>
              </Entry>
            ))}
          </ol>
        </CvSection>

        <CvSection title="Papers">
          <ol>
            {publications.map((p) => {
              const { named, more } = authorList(p.authors);
              return (
                <li key={p.id} className="cv-entry border-t border-border py-6 first:border-t-0 first:pt-0 last:pb-0">
                  <Link to={`/publications?p=${p.id}`} className="read-row group block py-2">
                    <span className="font-display text-[1.15rem] font-[620] leading-[1.25] tracking-[-0.015em] text-text-primary">
                      <span className="link-underline">{p.title}</span>
                    </span>
                  </Link>
                  <p className="mt-1.5 text-[15px] text-text-secondary">
                    {named.join(', ')}
                    {more ? ', et al.' : ''}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-text-tertiary">
                    <StatusChip status={p.status} />
                    {p.venue && <span className="text-text-secondary">{p.venue}</span>}
                    <span className="font-mono tabular">{p.year}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          <Link to="/publications" className="read-link cv-screen-only mt-6 text-[15px]">
            <span className="link-underline">See abstracts and citations</span>
            <ArrowRight size={15} strokeWidth={2} aria-hidden />
          </Link>
        </CvSection>
      </Wrap>
    </div>
  );
}
