import './read.css';
import RidgeField from '../../canvas/RidgeField';
import { Wrap } from '../ui/Section';

// Read-page masthead: a calm display title, one line of intro, and the dotted
// ridge on the horizon line where the page begins.
export default function PageHeader({ title, intro, children, after }) {
  return (
    <section className="read-masthead relative isolate">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(50% 75% at 88% 100%, rgb(var(--horizon) / calc(var(--horizon-strength) * 0.7)), transparent 70%)',
        }}
      />
      <Wrap className="pt-32 pb-10 sm:pt-40 sm:pb-14">
        <h1 className="font-display max-w-[16ch] text-[clamp(3rem,8.4vw,6rem)] font-[690] leading-[0.92] tracking-[-0.04em] text-text-primary">
          {title}
        </h1>
        {intro && (
          <p className="mt-6 max-w-[56ch] text-pretty text-[clamp(1.05rem,1.45vw,1.25rem)] leading-[1.55] text-text-secondary">
            {intro}
          </p>
        )}
        {children && <div className="mt-8 flex flex-wrap items-center gap-3">{children}</div>}
        {after}
      </Wrap>
      <RidgeField className="read-ridge pointer-events-none block h-12 w-full opacity-60 sm:h-16" />
      <div className="border-t border-border" />
    </section>
  );
}
