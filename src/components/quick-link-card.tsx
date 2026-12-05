import { linkDisplayTitle, linkDomain, safeHref } from "@/lib/links";
import type { Link } from "@/lib/schemas";
import { ArrowUpRightIcon } from "./icons";
import { SiteIcon } from "./site-icon";

/**
 * A bookmark on the home page. `tile` (default): a grid card, icon beside
 * title and domain. `row`: a table-of-contents line with a dotted leader. Opens in
 * a new tab.
 */
export function QuickLinkCard({
  link,
  guest = false,
  size = "md",
  variant = "tile",
}: {
  link: Link;
  guest?: boolean;
  size?: "sm" | "md";
  variant?: "tile" | "row";
}) {
  const href = safeHref(link.url);
  const domain = linkDomain(link.url);

  if (variant === "tile") {
    const tile = (
      <>
        <SiteIcon link={link} size={size} remote={!guest} />
        <span className="block min-w-0 flex-1">
          <span className="block truncate text-[14px] leading-5 font-medium transition-colors duration-120 ease-out group-hover:text-primary">{linkDisplayTitle(link)}</span>
          <span className="type-mono block truncate text-muted">{domain}</span>
        </span>
        {/* Out of the flow: titles get the full width; the arrow only shows on hover/focus. */}
        <ArrowUpRightIcon className="absolute top-2.5 right-2.5 size-3 text-primary opacity-0 transition-opacity duration-120 ease-out group-hover:opacity-100 group-focus-visible:opacity-100" />
      </>
    );
    const cls = "relative flex h-full items-center gap-3 px-3 py-2.5";
    return href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" title={link.url} className={`card-interactive group ${cls}`}>
        {tile}
      </a>
    ) : (
      <div className={`card ${cls}`}>{tile}</div>
    );
  }

  const body = (
    <>
      <SiteIcon link={link} size={size} remote={!guest} />
      <span className="min-w-0 truncate font-medium transition-colors duration-120 ease-out group-hover:text-primary">
        {linkDisplayTitle(link)}
      </span>
      <span aria-hidden="true" className="min-w-6 flex-1 translate-y-[4px] border-b border-dotted border-border-strong" />
      <span className="type-mono hidden max-w-[40%] truncate text-muted sm:block">{domain}</span>
      <ArrowUpRightIcon className="shrink-0 text-muted transition-colors duration-120 ease-out group-hover:text-primary" />
    </>
  );

  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" title={link.url} className="group flex items-center gap-3 py-2.5">
      {body}
    </a>
  ) : (
    <div className="flex items-center gap-3 py-2.5">{body}</div>
  );
}
