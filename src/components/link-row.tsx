import NextLink from "next/link";
import type { AppActions } from "@/lib/app-actions";
import { relativeTime } from "@/lib/date";
import { linkDisplayTitle, linkDomain, safeHref } from "@/lib/links";
import type { Link } from "@/lib/schemas";
import { CopyButton } from "./copy-button";
import { PencilIcon, PinIcon, TrashIcon } from "./icons";
import { SiteIcon } from "./site-icon";

/**
 * One saved link: site icon, title (opens in a new tab), domain, category tag.
 * `compact` is the read-only variant for side columns (copy only).
 */
export function LinkRow({
  link,
  timeZone,
  actions,
  guest = false,
  compact = false,
  showCategory = true,
}: {
  link: Link;
  timeZone: string;
  actions: Pick<AppActions, "setLinkPinned" | "updateLink" | "deleteLink">;
  /** Signed out: no site logos and no custom icons (both need the API). */
  guest?: boolean;
  compact?: boolean;
  /** Off inside a category folder, where the folder already says it. */
  showCategory?: boolean;
}) {
  const href = safeHref(link.url);
  const domain = linkDomain(link.url);
  const title = linkDisplayTitle(link);

  return (
    <li className="group enter flex items-center gap-3 px-4 py-2.5 transition-colors duration-120 ease-out hover:bg-surface-low">
      <SiteIcon link={link} size="sm" remote={!guest} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-medium hover:text-primary hover:underline"
              title={link.url}
            >
              {title}
            </a>
          ) : (
            <span className="truncate font-medium">{title}</span>
          )}
          {link.pinned ? (
            <span className="shrink-0 text-accent" title="Pinned">
              <PinIcon className="size-3.5" />
              <span className="sr-only">Pinned</span>
            </span>
          ) : null}
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="type-mono truncate text-muted">{domain}</span>
          {showCategory && link.category ? <span className="tag shrink-0 bg-tertiary/10 text-tertiary">{link.category}</span> : null}
          {!compact ? (
            <time dateTime={link.createdAt} className="type-mono hidden shrink-0 text-muted sm:inline">
              · {relativeTime(link.createdAt, timeZone)}
            </time>
          ) : null}
        </div>
      </div>

      <div
        className={`flex shrink-0 items-center ${
          compact
            ? ""
            : "opacity-0 transition-opacity duration-120 ease-out group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        }`}
      >
        <CopyButton text={link.url} />
        {!compact ? (
          <>
            <form action={actions.setLinkPinned.bind(null, link.id, !link.pinned)}>
              <button
                type="submit"
                className={`btn-icon ${link.pinned ? "text-accent" : ""}`}
                aria-label={link.pinned ? "Unpin bookmark" : "Pin bookmark"}
                title={link.pinned ? "Unpin bookmark" : "Pin bookmark"}
              >
                <PinIcon />
              </button>
            </form>

            <details className="relative">
              <summary className="btn-icon cursor-pointer list-none [&::-webkit-details-marker]:hidden" aria-label="Edit bookmark" title="Edit bookmark">
                <PencilIcon />
              </summary>
              <form
                action={actions.updateLink.bind(null, link.id)}
                className="card enter absolute right-0 z-10 mt-2 w-72 space-y-2 p-3 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]"
              >
                <input name="title" defaultValue={link.title} placeholder="Title" aria-label="Title" maxLength={200} className="field h-9 py-1.5" />
                <input
                  name="category"
                  defaultValue={link.category}
                  placeholder="Category"
                  aria-label="Category"
                  list="link-categories"
                  maxLength={40}
                  className="field h-9 py-1.5"
                />
                <button type="submit" className="btn-primary w-full justify-center">
                  Save link
                </button>
                {!guest ? (
                  <NextLink href={`/links/${link.id}/icon`} prefetch={false} className="btn-secondary w-full justify-center">
                    <SiteIcon link={link} size="xs" />
                    Change icon
                  </NextLink>
                ) : null}
              </form>
            </details>

            <details className="relative">
              <summary
                className="btn-icon cursor-pointer list-none hover:text-error [&::-webkit-details-marker]:hidden"
                aria-label="Delete bookmark"
                title="Delete bookmark"
              >
                <TrashIcon />
              </summary>
              <form
                action={actions.deleteLink.bind(null, link.id)}
                className="card enter absolute right-0 z-10 mt-2 w-56 space-y-3 p-3 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]"
              >
                <p className="type-body-sm">Delete this bookmark?</p>
                <button
                  type="submit"
                  className="w-full rounded bg-error px-3 py-2 text-sm font-medium text-on-error transition-opacity duration-120 ease-out hover:opacity-90"
                >
                  Delete link
                </button>
              </form>
            </details>
          </>
        ) : null}
      </div>
    </li>
  );
}
