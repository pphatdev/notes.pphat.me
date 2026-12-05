/**
 * Section heading: title and count on the left, optional controls on the right
 * ("Quick notes 6 ········ Pinned notes stay first"). The count is hidden at zero.
 */
export function SectionHeading({
  id,
  title,
  count,
  countLabel,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  /** Screen-reader text after the count, e.g. "open". */
  countLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex items-baseline gap-2.5">
        <h2 id={id} className="type-headline">
          {title}
        </h2>
        {count ? (
          <span className="count-badge">
            {count}
            {countLabel ? <span className="sr-only"> {countLabel}</span> : null}
          </span>
        ) : null}
      </div>
      {children ? <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">{children}</div> : null}
    </div>
  );
}
