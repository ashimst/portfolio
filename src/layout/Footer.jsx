import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import site from '../data/site.json';
import socials from '../data/socials.json';
import navigation from '../data/navigation.json';
import { getIcon } from '../utils/icons.jsx';
import { Wrap } from '../components/ui/Section';
import { realSocials } from '../utils/links';

export default function Footer() {
  const year = new Date().getFullYear();
  const links = realSocials(socials).filter((s) => s.icon !== 'Mail');
  // The big close belongs to Home; elsewhere it would outweigh the page's own content.
  const showClose = useLocation().pathname === '/';

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%]"
        style={{ background: 'radial-gradient(60% 80% at 50% 120%, rgb(var(--horizon) / var(--horizon-strength)), transparent 70%)' }}
      />
      <Wrap className={`relative pb-10 ${showClose ? 'pt-20 sm:pt-28' : 'pt-10'}`}>
        {showClose && (<>
        <h2 className="font-display max-w-[16ch] text-[clamp(2.4rem,6vw,5.5rem)] font-[680] leading-[0.95] tracking-[-0.04em] text-text-primary">
          Research, systems, and the work in between.
        </h2>
        <a
          href={`mailto:${site.email}`}
          className="group mt-8 inline-flex items-center gap-2 text-[clamp(1.1rem,2.2vw,1.6rem)] font-medium text-text-primary"
        >
          <span className="link-underline">{site.email}</span>
          <ArrowUpRight size={22} className="text-accent transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
        </>)}

        <div className={`${showClose ? 'mt-16 border-t border-border pt-8' : ''} grid gap-10 sm:grid-cols-[1fr_auto]`}>
          <ul className="flex flex-wrap gap-x-4">
            {navigation.map((n) => (
              <li key={n.path}>
                <Link to={n.path} className="inline-flex min-h-11 min-w-11 items-center px-1 text-[15px] text-text-secondary hover:text-text-primary">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="flex items-center gap-1">
            {links.map((s) => (
              <li key={s.platform}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.platform}
                  className="grid h-11 w-11 place-items-center rounded-full text-text-tertiary transition-colors duration-200 hover:bg-text-primary/[0.06] hover:text-text-primary"
                >
                  {getIcon(s.icon, { size: 18 })}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-8 text-[13px] text-text-tertiary">
          © {year} {site.name} · {site.affiliation} · {site.location}
        </p>
      </Wrap>
    </footer>
  );
}
