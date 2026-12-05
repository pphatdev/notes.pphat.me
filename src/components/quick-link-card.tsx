import { linkDisplayTitle, linkDomain, safeHref } from "@/lib/links";
import type { Link } from "@/lib/schemas";
import { ArrowUpRightIcon } from "./icons";

/** Compact card for the quick links strip: monogram tile, title, domain, ↗. Opens in a new tab. */
export function QuickLinkCard({ link }: { link: Link }) {
  const href = safeHref(link.url);
  const domain = linkDomain(link.url);
  const body = (
    <>
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-lg border border-border-subtle bg-surface-low font-serif text-[19px] text-primary uppercase"
      >
        {domain.charAt(0) || "·"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{linkDisplayTitle(link)}</span>
        <span className="type-mono block truncate text-muted">{domain}</span>
      </span>
      <ArrowUpRightIcon className="shrink-0 text-muted transition-colors duration-120 ease-out group-hover:text-primary" />
    </>
  );

  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={link.url}
      className="card-interactive enter group flex items-center gap-3 px-3.5 py-3"
    >
      {body}
    </a>
  ) : (
    <div className="card flex items-center gap-3 px-3.5 py-3">{body}</div>
  );
}
