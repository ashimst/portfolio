import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowDownToLine, ArrowUpRight, Check, Copy, Globe, Mail } from 'lucide-react';
import SEO from '../components/SEO';
import { Wrap } from '../components/ui/Section';
import Button from '../components/ui/Button';
import { getIcon } from '../utils/icons.jsx';
import { realSocials } from '../utils/links';
import { dur, ease } from '../motion/tokens';
import site from '../data/site.json';
import socials from '../data/socials.json';
import experience from '../data/experience.json';

const profiles = realSocials(socials).filter((s) => !s.url.startsWith('mailto:'));
const roles = experience.filter((e) => e.endDate === 'Present');

const handleOf = (url) => {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/$/, '');
    if (u.host.includes('scholar.google')) return 'scholar.google.com';
    return `${u.host.replace(/^www\./, '')}${path}`;
  } catch {
    return url;
  }
};

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
    } catch {
      // Clipboard blocked: fall back to a selection the visitor can copy.
      const t = document.createElement('textarea');
      t.value = site.email;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try {
        document.execCommand('copy');
      } finally {
        t.remove();
      }
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button type="button" onClick={copy} className="btn btn-glass glass w-full min-w-[11.5rem] sm:w-auto">
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={copied ? 'done' : 'idle'}
          className="inline-flex items-center gap-2"
          initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
          transition={{ duration: dur.fast, ease: ease.out }}
        >
          {copied ? <Check size={17} className="text-accent" /> : <Copy size={17} />}
          {copied ? 'Copied' : 'Copy email'}
        </m.span>
      </AnimatePresence>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Email address copied' : ''}
      </span>
    </button>
  );
}

export default function Contact() {
  return (
    <>
      <SEO
        title="Contact"
        description={`Contact ${site.name}, AI researcher at ${site.affiliation}, ${site.location}: email, GitHub, LinkedIn and Google Scholar.`}
      />

      <Wrap className="pb-20 pt-32 sm:pb-28 sm:pt-40">
        <h1 className="font-display text-[clamp(2.8rem,7.5vw,6rem)] font-[700] leading-[0.92] tracking-[-0.04em] text-text-primary">
          Contact
        </h1>
        <p className="mt-6 max-w-[50ch] text-[clamp(1.05rem,1.4vw,1.25rem)] leading-[1.55] text-text-secondary">
          Email is the best way to reach me about research positions, collaborations or any project on this site.
        </p>

        <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-20">
          {/* Email: the one action on this page */}
          <section aria-labelledby="email-title">
            <h2 id="email-title" className="text-[14px] font-medium text-text-tertiary">
              Email
            </h2>
            <a
              href={`mailto:${site.email}`}
              className="link-underline mt-3 inline break-all font-display text-[clamp(1.6rem,3.6vw,3rem)] font-[620] leading-[1.15] tracking-[-0.03em] text-text-primary"
            >
              {site.email}
            </a>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={`mailto:${site.email}`} className="w-full sm:w-auto">
                <Mail size={17} /> Send an email
              </Button>
              <CopyEmail />
            </div>

            <dl className="mt-14 grid gap-6 border-t border-border pt-8 sm:grid-cols-2">
              <div>
                <dt className="text-[14px] text-text-tertiary">Affiliation</dt>
                <dd className="mt-1.5 text-[16px] leading-[1.55] text-text-primary">
                  {roles.map((r) => (
                    <span key={r.id} className="block">
                      {r.title}, {r.organization}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-[14px] text-text-tertiary">Based in</dt>
                <dd className="mt-1.5 text-[16px] leading-[1.55] text-text-primary">
                  {site.affiliation.split('&').pop().trim()}, {site.location}
                </dd>
              </div>
            </dl>
          </section>

          {/* Profiles: only links with real values */}
          <section aria-labelledby="profiles-title">
            <h2 id="profiles-title" className="text-[14px] font-medium text-text-tertiary">
              Profiles
            </h2>
            <ul className="mt-3 border-b border-border">
              {profiles.map((s) => (
                <li key={s.platform}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-h-[4.5rem] items-center gap-4 border-t border-border py-3"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary transition-colors duration-200 group-hover:text-text-primary">
                      {getIcon(s.icon, { size: 18 })}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16.5px] font-medium text-text-primary">{s.platform}</span>
                      <span className="block truncate text-[13.5px] text-text-tertiary">{handleOf(s.url)}</span>
                    </span>
                    <ArrowUpRight
                      size={18}
                      aria-hidden
                      className="shrink-0 text-text-tertiary transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                    />
                  </a>
                </li>
              ))}
              {site.website && (
                <li>
                  <a
                    href={site.website}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-h-[4.5rem] items-center gap-4 border-t border-border py-3"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary transition-colors duration-200 group-hover:text-text-primary">
                      <Globe size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16.5px] font-medium text-text-primary">Noesis Frameworks</span>
                      <span className="block truncate text-[13.5px] text-text-tertiary">{handleOf(site.website)}</span>
                    </span>
                    <ArrowUpRight
                      size={18}
                      aria-hidden
                      className="shrink-0 text-text-tertiary transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                    />
                  </a>
                </li>
              )}
            </ul>
            <a
              href={site.resumeUrl}
              download
              className="group mt-6 inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-text-primary"
            >
              <ArrowDownToLine size={16} className="text-accent" />
              <span className="link-underline">Download the CV (PDF)</span>
            </a>
          </section>
        </div>
      </Wrap>
    </>
  );
}
