// Page section on the shared wrap: equal left/right edges everywhere.
export function Wrap({ className = '', children }) {
  return <div className={`mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12 ${className}`}>{children}</div>;
}

export default function Section({ id, title, action, className = '', children }) {
  return (
    <section id={id} className={`relative py-20 sm:py-28 ${className}`}>
      <Wrap>
        {title && (
          <div className="mb-10 sm:mb-14 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-[clamp(2rem,4.2vw,3.6rem)] font-[650] leading-[1] tracking-[-0.035em] text-text-primary">
              {title}
            </h2>
            {action}
          </div>
        )}
        {children}
      </Wrap>
    </section>
  );
}
