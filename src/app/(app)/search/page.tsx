import type { Metadata } from "next";
import { GuestSearch } from "@/components/guest/guest-pages";
import { SEARCH_LIMIT, SearchStartView, SearchView } from "@/components/views/search-view";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { linkListSchema, noteListSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import * as actions from "../actions";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Search", robots: PRIVATE_ROBOTS };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim().slice(0, 200) ?? "";
  const timeZone = await appTimeZone();

  if (!q) return <SearchStartView />;
  if (!(await hasSession())) return <GuestSearch q={q} timeZone={timeZone} />;

  const query = new URLSearchParams({ search: q, limit: String(SEARCH_LIMIT) });
  const [notes, links] = await loadWithSession(`/search?${new URLSearchParams({ q })}`, () =>
    Promise.all([api(`/notes?${query}`, noteListSchema), api(`/links?${query}`, linkListSchema)]),
  );

  return (
    <SearchView
      q={q}
      notes={notes.data}
      notesTotal={notes.pagination.total}
      links={links.data}
      linksTotal={links.pagination.total}
      timeZone={timeZone}
      actions={actions}
      guest={false}
    />
  );
}
