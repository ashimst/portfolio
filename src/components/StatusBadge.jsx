// Status shown as its real words, with a dot that says how far along it is:
// alpenglow = moving now, ring = under review, solid ink = done, hollow = being written.
const KIND = {
  'Active Development': 'live',
  Development: 'live',
  Active: 'live',
  Prototype: 'live',
  'Submitted to NeurIPS': 'review',
  Submitted: 'review',
  'Under Review': 'review',
  Accepted: 'done',
  Completed: 'done',
  Published: 'done',
  Research: 'draft',
  'In Preparation': 'draft',
  'Working Paper': 'draft',
  Paused: 'draft',
};

const DOT = {
  live: 'bg-accent',
  review: 'border-[1.5px] border-accent',
  done: 'bg-text-secondary',
  draft: 'border-[1.5px] border-text-tertiary',
};

// Same stage, same words everywhere.
const LABEL = { Development: 'Active Development', Active: 'Active Development' };

export default function StatusBadge({ status, className = '' }) {
  if (!status) return null;
  const kind = KIND[status] ?? (/submit|review/i.test(status) ? 'review' : 'draft');
  return (
    <span
      className={`inline-flex h-7 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface/70 px-2.5 text-[12.5px] font-medium leading-none text-text-secondary ${className}`}
    >
      <span aria-hidden className={`h-[7px] w-[7px] shrink-0 rounded-full ${DOT[kind]}`} />
      {LABEL[status] ?? status}
    </span>
  );
}
