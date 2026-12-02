// The one glass primitive. Use it for chrome that floats over a live ground.
export default function Glass({ as: Tag = 'div', className = '', radius = 'glass', children, ...rest }) {
  const r = radius === 'pill' ? 'rounded-full' : radius === 'none' ? '' : 'rounded-[var(--radius-glass)]';
  return (
    <Tag className={`glass ${r} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
