import { m } from 'framer-motion';
import { spring } from '../motion/tokens';

// Chip row with one shared active pill that slides between choices.
// options: [{ value, label, count }]
export default function FilterBar({ label, options, value, onChange, layoutId, className = '' }) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-1.5 ${className}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
              active ? 'text-accent-ink' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {active && (
              <m.span
                layoutId={layoutId}
                transition={spring.snappy}
                aria-hidden
                className="absolute inset-0 rounded-full bg-accent"
              />
            )}
            {!active && <span aria-hidden className="absolute inset-0 rounded-full border border-border" />}
            <span className="relative">{o.label}</span>
            {o.count != null && (
              <span className={`relative font-mono text-[12px] tabular ${active ? 'opacity-75' : 'text-text-tertiary'}`}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
