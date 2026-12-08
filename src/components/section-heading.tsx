/**
 * Section heading: title and count on the left, optional controls on the right
 * ("Quick notes 6 ········ Pinned notes stay first"). The count is hidden at zero.
 */
export function SectionHeading({
  id,
  title,
  count,
  countLabel,
  action,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  /** Screen-reader text after the count, e.g. "open". */
  countLabel?: string;
  /** A small button beside the title, e.g. "Add". */
  action?: React.ReactNode;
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
        {action ? <div className="ml-1 self-center">{action}</div> : null}
      </div>
      {children ? <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">{children}</div> : null}
    </div>
  );
}
