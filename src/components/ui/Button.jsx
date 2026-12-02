import { Link } from 'react-router-dom';

// One button pair for the whole site: primary (alpenglow) and glass.
export default function Button({ to, href, variant = 'primary', className = '', children, ...rest }) {
  const cls = `btn ${variant === 'glass' ? 'btn-glass glass' : 'btn-primary'} ${className}`;
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{children}</a>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}
