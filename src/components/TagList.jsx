// Plain tag run: text separated by hairline pills. Default export kept for NoteCard/NoteDetail.
export default function TagList({ tags, className = '', max }) {
  if (!tags || tags.length === 0) return null;
  const shown = max ? tags.slice(0, max) : tags;
  const rest = max ? tags.length - shown.length : 0;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Tags">
      {shown.map((tag) => (
        <li
          key={tag}
          className="rounded-full border border-border px-2.5 py-[3px] text-[12.5px] leading-[1.4] text-text-tertiary"
        >
          {tag}
        </li>
      ))}
      {rest > 0 && (
        <li className="px-1 py-[3px] text-[12.5px] leading-[1.4] text-text-tertiary tabular">+{rest}</li>
      )}
    </ul>
  );
}
