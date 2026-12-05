import type { Metadata } from "next";
import { GuestLinks } from "@/components/guest/guest-pages";
import { LinksView } from "@/components/views/links-view";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { type Link as SavedLink, linkCategoriesSchema, linkListSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import * as actions from "../actions";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Bookmarks", robots: PRIVATE_ROBOTS };

/** The API pages at 100; a personal link list is far below this cap. */
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

export default async function LinksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; focus?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 200) ?? "";
  const category = sp.category?.trim().slice(0, 40) || undefined;
  const timeZone = await appTimeZone();

  if (!(await hasSession())) return <GuestLinks q={q} category={category} focus={sp.focus} timeZone={timeZone} />;

  const self = (() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (category) p.set("category", category);
    const s = p.toString();
    return s ? `/links?${s}` : "/links";
  })();

  const [links, categories] = await loadWithSession(self, async () => {
    const all: SavedLink[] = [];
    let total = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (q) query.set("search", q);
      const res = await api(`/links?${query}`, linkListSchema);
      all.push(...res.data);
      total = res.pagination.total;
      if (page >= res.pagination.totalPages) break;
    }
    return [{ data: all, total }, await api("/links/categories", linkCategoriesSchema)] as const;
  });

  return (
    <LinksView
      links={links.data}
      total={links.total}
      categories={categories.data}
      q={q}
      category={category}
      focus={sp.focus}
      timeZone={timeZone}
      actions={actions}
      guest={false}
    />
  );
}
