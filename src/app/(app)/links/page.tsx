import type { Metadata } from "next";
import Link from "next/link";
import { AddLinkForm } from "@/components/add-link-form";
import { ChevronLeftIcon, ChevronRightIcon, PinIcon } from "@/components/icons";
import { LinkRow } from "@/components/link-row";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { linkCategoriesSchema, linkListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";

export const metadata: Metadata = { title: "Quick links" };

const PAGE_SIZE = 30;

export default async function LinksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; pinned?: string; page?: string; focus?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 200) ?? "";
  const category = sp.category?.trim().slice(0, 40) || undefined;
  const pinnedOnly = sp.pinned === "1";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const timeZone = await appTimeZone();

  /** Build a /links URL from the current filters plus overrides. Filters are exclusive. */
  const href = (over: { q?: string; category?: string | null; pinned?: boolean; page?: number }) => {
    const p = new URLSearchParams();
    const nextQ = over.q ?? q;
    const nextCategory = over.category === null ? undefined : (over.category ?? category);
    const nextPinned = over.pinned ?? pinnedOnly;
    if (nextQ) p.set("q", nextQ);
    if (nextCategory) p.set("category", nextCategory);
    if (nextPinned) p.set("pinned", "1");
    if ((over.page ?? 1) > 1) p.set("page", String(over.page));
    const s = p.toString();
    return s ? `/links?${s}` : "/links";
  };

  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (q) query.set("search", q);
  if (category) query.set("category", category);
  if (pinnedOnly) query.set("pinned", "true");

  const [links, categories] = await loadWithSession(href({ page }), () =>
    Promise.all([api(`/links?${query}`, linkListSchema), api("/links/categories", linkCategoriesSchema)]),
  );
  const filtered = Boolean(q || category || pinnedOnly);

  return (
    <main className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="type-mono mb-1 text-muted">
          {links.pagination.total} {links.pagination.total === 1 ? "link" : "links"}
        </p>
        <h1 className="type-display">Quick links</h1>
      </div>

      <AddLinkForm categories={categories.data.map((c) => c.name)} autoFocus={sp.focus === "link"} />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={href({ category: null, pinned: false })}
          prefetch={false}
          className="chip"
          aria-current={!category && !pinnedOnly ? "page" : undefined}
        >
          All
        </Link>
        <Link
          href={href({ category: null, pinned: true })}
          prefetch={false}
          className="chip"
          aria-current={pinnedOnly ? "page" : undefined}
        >
          <PinIcon className="size-3.5" />
          Pinned
        </Link>
        {categories.data.map((c) => (
          <Link
            key={c.name}
            href={href({ category: c.name, pinned: false })}
            prefetch={false}
            className="chip"
            aria-current={category === c.name ? "page" : undefined}
          >
            {c.name}
            <span className="type-mono opacity-70">{c.count}</span>
          </Link>
        ))}
        {q ? (
          <span className="chip gap-2 border-border-strong pr-1.5 text-on-surface">
            <span className="max-w-48 truncate">“{q}”</span>
            <Link
              href={href({ q: "" })}
              prefetch={false}
              className="grid size-5 place-items-center rounded-full text-muted hover:bg-surface-container hover:text-on-surface"
              aria-label="Clear search"
            >
              ×
            </Link>
          </span>
        ) : null}
      </div>

      {links.data.length ? (
        <ul className="card divide-y divide-border-subtle">
          {links.data.map((link) => (
            <LinkRow key={link.id} link={link} timeZone={timeZone} />
          ))}
        </ul>
      ) : (
        <div className="card px-6 py-12 text-center text-muted">
          {filtered ? (
            <>
              No matching links.{" "}
              <Link href="/links" prefetch={false} className="text-primary hover:underline">
                Clear filters
              </Link>{" "}
              or add one above.
            </>
          ) : (
            <>No quick links yet. Paste one above and press Enter.</>
          )}
        </div>
      )}

      {links.pagination.totalPages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between pt-2">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} prefetch={false} className="btn-secondary">
              <ChevronLeftIcon />
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="type-mono text-muted">
            {page} / {links.pagination.totalPages}
          </span>
          {page < links.pagination.totalPages ? (
            <Link href={href({ page: page + 1 })} prefetch={false} className="btn-secondary">
              Older
              <ChevronRightIcon />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </main>
  );
}
