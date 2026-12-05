/** Home section heading: icon tile, title, a count badge (hidden at zero), and an optional aside. */
export function SectionHeading({
  id,
  icon,
  title,
  count,
  countLabel,
  className = "flex flex-wrap items-center gap-x-4 gap-y-2",
  children,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  count?: number;
  /** Screen-reader text for the badge, e.g. "open". */
  countLabel?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={className}>
      <h2 id={id} className="flex items-center gap-3 text-[22px] leading-7 font-bold tracking-tight">
        <span className="icon-tile">{icon}</span>
        {title}
        {count ? (
          <span className="count-badge tracking-normal">
            {count}
            {countLabel ? <span className="sr-only"> {countLabel}</span> : null}
          </span>
        ) : null}
      </h2>
      {children}
    </div>
  );
}
