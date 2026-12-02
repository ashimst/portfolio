import { ArrowUpRight } from 'lucide-react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatEntryDate(date) {
  const [y, mo, d] = (date || '').split('-');
  if (!mo) return y;
  return `${d ? `${Number(d)} ` : ''}${MONTHS[Number(mo) - 1]} ${y}`;
}

// One dated row in a chronological list: date column, then what happened.
export default function TimelineItem({ item }) {
  const { date, title, description, kind, link } = item;
  return (
    <li className="grid gap-x-10 gap-y-2 border-t border-border py-7 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:py-8">
      <div className="flex items-baseline gap-3 sm:flex-col sm:gap-1.5">
        <time dateTime={date} className="font-mono text-[13.5px] text-text-primary tabular">
          {formatEntryDate(date)}
        </time>
        {kind && <span className="text-[13px] text-text-tertiary">{kind}</span>}
      </div>
      <div className="max-w-[62ch]">
        <h3 className="font-display text-[1.3rem] font-[620] leading-[1.2] tracking-[-0.02em] text-text-primary sm:text-[1.45rem]">
          {link ? (
            <a href={link} target="_blank" rel="noreferrer" className="link-underline inline">
              {title}
              <ArrowUpRight size={18} aria-hidden className="ml-1 inline -translate-y-0.5 text-text-tertiary" />
            </a>
          ) : (
            title
          )}
        </h3>
        {description && <p className="mt-2 text-[15.5px] leading-[1.6] text-text-secondary">{description}</p>}
      </div>
    </li>
  );
}
