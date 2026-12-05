import type { Metadata } from "next";
import { GuestNotes } from "@/components/guest/guest-pages";
import { NOTES_PAGE_SIZE, NotesView, notesHref } from "@/components/views/notes-view";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { noteListSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import * as actions from "../actions";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Quick notes", robots: PRIVATE_ROBOTS };

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; pinned?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 200) ?? "";
  const pinnedOnly = sp.pinned === "1";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const timeZone = await appTimeZone();

  if (!(await hasSession())) return <GuestNotes q={q} pinnedOnly={pinnedOnly} page={page} timeZone={timeZone} />;

  const query = new URLSearchParams({ page: String(page), limit: String(NOTES_PAGE_SIZE) });
  if (q) query.set("search", q);
  if (pinnedOnly) query.set("pinned", "true");

  const { data, pagination } = await loadWithSession(notesHref({ q, pinned: pinnedOnly, page }), () => api(`/notes?${query}`, noteListSchema));

  return <NotesView notes={data} pagination={pagination} q={q} pinnedOnly={pinnedOnly} page={page} timeZone={timeZone} actions={actions} />;
}
