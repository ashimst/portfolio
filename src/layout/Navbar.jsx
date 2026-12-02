import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowDownToLine, Menu, Moon, Sun, X } from 'lucide-react';
import navigation from '../data/navigation.json';
import site from '../data/site.json';
import { applyTheme, getThemePreference } from '../utils/theme';
import { dur, ease, spring } from '../motion/tokens';

const links = navigation.filter((n) => n.path !== '/' && n.path !== '/cv');

function useActive() {
  const { pathname } = useLocation();
  return (path) => (path === '/' ? pathname === '/' : pathname.startsWith(path));
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => getThemePreference() === 'dark');
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    applyTheme(next);
    setDark(!dark);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative grid h-11 w-11 place-items-center rounded-full text-text-secondary transition-colors duration-200 hover:text-text-primary"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={dark ? 'sun' : 'moon'}
          initial={{ opacity: 0, rotate: -20, scale: 0.9 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 20, scale: 0.9 }}
          transition={{ duration: dur.base, ease: ease.out }}
          className="grid place-items-center"
        >
          {dark ? <Sun size={17} strokeWidth={1.8} /> : <Moon size={17} strokeWidth={1.8} />}
        </m.span>
      </AnimatePresence>
    </button>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const isActive = useActive();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
      <nav
        aria-label="Primary"
        className="glass pointer-events-auto mx-auto flex h-14 max-w-[1100px] items-center gap-2 rounded-full pl-5 pr-2"
      >
        <Link to="/" className="font-display mr-auto text-[17px] font-[680] tracking-[-0.03em] text-text-primary">
          {site.name}
        </Link>

        <ul className="hidden items-center lg:flex">
          {links.map((item) => {
            const active = isActive(item.path);
            return (
              <li key={item.path} className="relative">
                {active && (
                  <m.span
                    layoutId="nav-active"
                    transition={spring.snappy}
                    className="absolute inset-0 rounded-full bg-text-primary/[0.08]"
                    aria-hidden
                  />
                )}
                <Link
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative block whitespace-nowrap rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors duration-200 ${
                    active ? 'text-text-primary' : 'text-text-tertiary hover:text-text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <ThemeToggle />

        <a
          href={site.resumeUrl}
          download
          className="btn btn-primary hidden !min-h-11 !px-4 !text-[14px] sm:inline-flex"
        >
          <ArrowDownToLine size={15} strokeWidth={2} />
          CV
        </a>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="grid h-11 w-11 place-items-center rounded-full text-text-primary lg:hidden"
        >
          {open ? <X size={19} /> : <Menu size={19} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: dur.fast, ease: ease.out } }}
            transition={{ duration: dur.base, ease: ease.out }}
            style={{ transformOrigin: 'top center' }}
            className="glass pointer-events-auto mx-auto mt-2 max-w-[1100px] rounded-[28px] p-3 lg:hidden"
          >
            <ul>
              {navigation.map((item, i) => (
                <m.li
                  key={item.path}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: dur.base, ease: ease.out, delay: 0.03 * i }}
                >
                  <Link
                    to={item.path}
                    aria-current={isActive(item.path) ? 'page' : undefined}
                    className={`font-display block rounded-2xl px-4 py-3 text-[26px] font-[620] tracking-[-0.03em] ${
                      isActive(item.path) ? 'text-text-primary bg-text-primary/[0.07]' : 'text-text-secondary'
                    }`}
                  >
                    {item.label}
                  </Link>
                </m.li>
              ))}
            </ul>
            <a href={site.resumeUrl} download className="btn btn-primary mt-2 w-full">
              <ArrowDownToLine size={16} /> Download CV
            </a>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
