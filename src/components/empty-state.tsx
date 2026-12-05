/** Dashed placeholder for an empty section: icon, one line of title, a hint, and an optional action. */
export function EmptyState({
  icon,
  title,
  hint,
  action,
  className = "",
}: {
  icon: React.ReactNode;
  title: string;
  hint?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`empty-state ${className}`}>
      <span className="icon-tile mb-2 size-10 rounded-xl">{icon}</span>
      <p className="font-semibold">{title}</p>
      {hint ? <p className="type-body-sm max-w-sm text-muted">{hint}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
