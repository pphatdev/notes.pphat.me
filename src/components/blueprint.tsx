/*
 * Blueprint motifs for the home hero (after registry.pphat.me): a hairline grid with plus marks,
 * a coordinate ruler and corner brackets. All decorative (aria-hidden),
 * drawn with theme tokens so they follow light and dark.
 */

/** A 96px plus mark, used as a mask so it takes the token colour (data: is allowed by the CSP). */
const PLUS_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cpath d='M48 43v10M43 48h10' stroke='black' stroke-width='1'/%3E%3C/svg%3E\")";

const RULER = Array.from({ length: 13 }, (_, i) =>
  String(i * 96).padStart(4, "0"),
);

/** Full-bleed grid behind the hero, fading out towards the edges. */
export function BlueprintBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-[-5rem] bottom-[-2rem] left-1/2 -z-10 w-[min(calc(100vw-2rem),1280px)] -translate-x-1/2"
    >
      {/* The grid fades out towards the edges. */}
      <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_72%)]">
        {/* Grid lines every 48px. */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border-subtle)_1px,transparent_1px),linear-gradient(to_bottom,var(--border-subtle)_1px,transparent_1px)] bg-[size:48px_48px] bg-center opacity-70" />
        {/* Plus marks every 96px, on the grid crossings. */}
        <div
          className="absolute inset-0 bg-border-strong"
          style={{
            maskImage: PLUS_MASK,
            WebkitMaskImage: PLUS_MASK,
            maskPosition: "center",
            WebkitMaskPosition: "center",
          }}
        />
        {/* Coordinate ruler along the top. */}
        <div className="absolute inset-x-6 top-20 hidden justify-between font-mono text-[10px] tracking-wider text-muted/70 sm:flex">
          {RULER.map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Wrap content in four corner brackets (the registry's panel frame). */
export function Corners({
  children,
  className = "",
  tone = "muted",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "muted" | "primary";
}) {
  const color = tone === "primary" ? "border-primary/70" : "border-current";
  const corner = `pointer-events-none absolute size-2.5 ${color}`;
  return (
    <div className={`relative ${className}`}>
      <span
        aria-hidden="true"
        className={`${corner} top-0 left-0 border-t border-l`}
      />
      <span
        aria-hidden="true"
        className={`${corner} top-0 right-0 border-t border-r`}
      />
      <span
        aria-hidden="true"
        className={`${corner} bottom-0 left-0 border-b border-l`}
      />
      <span
        aria-hidden="true"
        className={`${corner} right-0 bottom-0 border-r border-b`}
      />
      {children}
    </div>
  );
}
