import { useRef } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { ArrowDownToLine, ArrowRight } from 'lucide-react';
import Button from '../ui/Button';
import Glass from '../ui/Glass';
import { Wrap } from '../ui/Section';
import RidgeField from '../../canvas/RidgeField';
import ParticleName from '../../canvas/ParticleName';
import { ease } from '../../motion/tokens';
import site from '../../data/site.json';
import home from '../../data/home.json';
import experience from '../../data/experience.json';

const current = experience.find((e) => e.endDate === 'Present') ?? experience[0];

export default function Hero() {
  const sectionRef = useRef(null);
  const nameRef = useRef(null);
  const reduce = useReducedMotion();
  const [first, ...rest] = site.name.split(' ');

  // Supporting copy rises in early, while the particles are still gathering;
  // it is the page's first readable content, so it never waits on the name.
  // The glass card skips the blur: a filter over backdrop-filter repaints both.
  const rise = (i, blur = true) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : {
          initial: { opacity: 0, y: 14, ...(blur && { filter: 'blur(4px)' }) },
          animate: { opacity: 1, y: 0, ...(blur && { filter: 'blur(0px)' }) },
          transition: { duration: 0.55, ease: ease.out, delay: 0.25 + i * 0.08 },
        };

  return (
    <section ref={sectionRef} className="relative isolate overflow-hidden" aria-labelledby="hero-name">
      {/* lit horizon: the glow the glass sits over */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(70% 55% at 50% 100%, rgb(var(--horizon) / var(--horizon-strength)), transparent 70%), radial-gradient(40% 40% at 85% 20%, rgb(var(--horizon) / calc(var(--horizon-strength) * 0.35)), transparent 70%)',
        }}
      />
      <RidgeField className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[30%] w-full" />
      <ParticleName containerRef={sectionRef} nameRef={nameRef} />

      <Wrap className="relative flex min-h-[100svh] flex-col justify-center pb-[18svh] pt-28 sm:pt-32">
        <h1
          id="hero-name"
          ref={nameRef}
          data-particles={reduce ? 'off' : 'pending'}
          className="hero-name font-display text-[clamp(4.4rem,19.5vw,20rem)] font-[720] leading-[0.84] tracking-[-0.04em] text-text-primary"
        >
          <span data-line className="block w-fit">{first}</span>
          <span data-line className="block w-fit">{rest.join(' ')}</span>
        </h1>

        <div className="mt-10 grid items-end gap-8 lg:mt-12 lg:grid-cols-[minmax(0,36rem)_1fr]">
          <div>
            {/* the bio is the LCP element: it paints with the HTML, never behind a fade */}
            <p className="max-w-[38ch] text-[clamp(1.1rem,1.55vw,1.35rem)] leading-[1.5] text-text-secondary">
              {site.shortBio}
            </p>
            <m.div {...rise(1)} className="mt-7 flex flex-wrap gap-3">
              <Button to={home.hero.primaryButton.path} className="w-full sm:w-auto">
                View research <ArrowRight size={17} data-nudge />
              </Button>
              <Button href={site.resumeUrl} download variant="glass" className="w-full sm:w-auto">
                <ArrowDownToLine size={17} /> Download CV
              </Button>
            </m.div>
          </div>

          <m.div {...rise(2, false)} className="lg:justify-self-end">
            <Glass className="flex items-center gap-4 p-3 pr-6">
              <img
                src="/img/profile-160.webp"
                alt={`Portrait of ${site.name}`}
                width="64"
                height="64"
                className="h-16 w-16 shrink-0 rounded-[14px] object-cover"
              />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-text-primary">{site.title}</p>
                <p className="text-[14px] text-text-secondary">
                  {current.title}, {current.organization}
                </p>
                <p className="mt-1 flex items-center gap-2 text-[13px] text-text-tertiary">
                  <span className="relative inline-flex h-2 w-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 [animation-iteration-count:3] motion-reduce:hidden" />
                    <span className="relative h-2 w-2 rounded-full bg-accent" />
                  </span>
                  {site.affiliation.split('&').pop().trim()}, {site.location}
                </p>
              </div>
            </Glass>
          </m.div>
        </div>
      </Wrap>
    </section>
  );
}
