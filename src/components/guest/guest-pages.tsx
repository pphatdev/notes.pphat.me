"use client";

import { notFound } from "next/navigation";
import { useGuestActions } from "@/lib/guest/actions";
import { dayTasks, findNote, inboxTasks, linkCategories, listLinks, listNotes } from "@/lib/guest/data";
import { useGuestData } from "@/lib/guest/store";
import { formatTodayLabel, HOME_LINKS_LIMIT, HOME_NOTES_SHOWN, HomeHero, HomeView } from "../views/home-view";
import { LinksView } from "../views/links-view";
import { NOTES_PAGE_SIZE, NotesView } from "../views/notes-view";
import { NoteView } from "../views/note-view";
import { SEARCH_LIMIT, SearchView } from "../views/search-view";
import { TodayView } from "../views/today-view";

/**
 * Signed-out pages: the same views as signed in, fed from this browser's localStorage
 * and the browser-only actions. The server can't see localStorage, so the first render
 * (server and hydration) is an empty placeholder.
 */

function Loading() {
  return <main aria-busy="true" className="min-h-[50dvh]" />;
}

export function GuestHome({ focus, linkCategory, today, timeZone }: { focus?: string; linkCategory?: string; today: string; timeZone: string }) {
  const data = useGuestData();
  const actions = useGuestActions();
  // The title and search don't need browser data: render them on the server too.
  if (!data) {
    return (
      <main className="space-y-16">
        <HomeHero todayLabel={formatTodayLabel(today)} focus={focus} />
        <div aria-busy="true" className="min-h-[50dvh]" />
      </main>
    );
  }

  const links = listLinks(data, { limit: HOME_LINKS_LIMIT });
  const categories = linkCategories(data);
  const notes = listNotes(data, { limit: HOME_NOTES_SHOWN });
  return (
    <HomeView
      data={{
        links: links.data,
        allLinksTotal: links.pagination.total,
        categories,
        tasks: dayTasks(data, today),
        notes: notes.data,
        notesTotal: notes.pagination.total,
      }}
      actions={actions}
      guest
      focus={focus}
      linkCategory={linkCategory}
      today={today}
      timeZone={timeZone}
    />
  );
}

export function GuestToday({ date, today, focus }: { date: string; today: string; focus?: string }) {
  const data = useGuestData();
  const actions = useGuestActions();
  if (!data) return <Loading />;
  return <TodayView day={dayTasks(data, date)} inbox={inboxTasks(data)} date={date} today={today} focus={focus} actions={actions} />;
}

export function GuestNotes({ q, pinnedOnly, page, timeZone }: { q: string; pinnedOnly: boolean; page: number; timeZone: string }) {
  const data = useGuestData();
  const actions = useGuestActions();
  if (!data) return <Loading />;
  const result = listNotes(data, { search: q || undefined, pinned: pinnedOnly ? true : undefined, page, limit: NOTES_PAGE_SIZE });
  return <NotesView notes={result.data} pagination={result.pagination} q={q} pinnedOnly={pinnedOnly} page={page} timeZone={timeZone} actions={actions} />;
}

export function GuestNote({ id, timeZone }: { id: string; timeZone: string }) {
  const data = useGuestData();
  const actions = useGuestActions();
  if (!data) return <Loading />;
  const note = findNote(data, id);
  if (!note) notFound();
  return <NoteView note={note} timeZone={timeZone} actions={actions} />;
}

export function GuestLinks({ q, category, focus, timeZone }: { q: string; category?: string; focus?: string; timeZone: string }) {
  const data = useGuestData();
  const actions = useGuestActions();
  if (!data) return <Loading />;
  const links = listLinks(data, { search: q || undefined, limit: Number.MAX_SAFE_INTEGER });
  return (
    <LinksView
      links={links.data}
      total={links.pagination.total}
      categories={linkCategories(data)}
      q={q}
      category={category}
      focus={focus}
      timeZone={timeZone}
      actions={actions}
      guest
    />
  );
}

export function GuestSearch({ q, timeZone }: { q: string; timeZone: string }) {
  const data = useGuestData();
  const actions = useGuestActions();
  if (!data) return <Loading />;
  const notes = listNotes(data, { search: q, limit: SEARCH_LIMIT });
  const links = listLinks(data, { search: q, limit: SEARCH_LIMIT });
  return (
    <SearchView
      q={q}
      notes={notes.data}
      notesTotal={notes.pagination.total}
      links={links.data}
      linksTotal={links.pagination.total}
      timeZone={timeZone}
      actions={actions}
      guest
    />
  );
}
