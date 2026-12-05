import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import type { Note } from "@/lib/schemas";
import { ChevronLeftIcon, ChevronRightIcon, PinIcon, PlusIcon } from "../icons";
import { NoteCard } from "../note-card";
import { GradientTitle } from "../gradient-title";

export const NOTES_PAGE_SIZE = 24;

/** Build a /notes URL from filters. */
export function notesHref({ q, pinned, page }: { q: string; pinned: boolean; page: number }): string {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (pinned) p.set("pinned", "1");
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `/notes?${s}` : "/notes";
}

/** All quick notes: pinned filter, search chip, pages. */
export function NotesView({
  notes,
  pagination,
  q,
  pinnedOnly,
  page,
  timeZone,
  actions,
}: {
  notes: Note[];
  pagination: { total: number; totalPages: number };
  q: string;
  pinnedOnly: boolean;
  page: number;
  timeZone: string;
  actions: AppActions;
}) {
  const href = (over: { q?: string; pinned?: boolean; page?: number }) =>
    notesHref({ q: over.q ?? q, pinned: over.pinned ?? pinnedOnly, page: over.page ?? 1 });

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="type-mono mb-1 text-muted">
            {pagination.total} {pagination.total === 1 ? "note" : "notes"}
          </p>
          <h1 className="type-display">
            <GradientTitle text="Quick notes" />
          </h1>
        </div>
        <form action={actions.createNote}>
          <button type="submit" className="btn-primary">
            <PlusIcon />
            New note
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={href({ pinned: false })} prefetch={false} className="chip" aria-current={!pinnedOnly ? "page" : undefined}>
          All
        </Link>
        <Link href={href({ pinned: true })} prefetch={false} className="chip" aria-current={pinnedOnly ? "page" : undefined}>
          <PinIcon className="size-3.5" />
          Pinned
        </Link>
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

      {notes.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
          {notes.map((note) => (
            <li key={note.id}>
              <NoteCard note={note} timeZone={timeZone} actions={actions} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="card px-6 py-12 text-center text-muted">
          {q || pinnedOnly ? (
            <>
              No matching notes.{" "}
              <Link href="/notes" prefetch={false} className="text-primary hover:underline">
                Clear filters
              </Link>{" "}
              or capture a new note.
            </>
          ) : (
            <>No quick notes yet. Capture one from Today or press New note.</>
          )}
        </div>
      )}

      {pagination.totalPages > 1 ? (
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
            {page} / {pagination.totalPages}
          </span>
          {page < pagination.totalPages ? (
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
