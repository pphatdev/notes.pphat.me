import Link from "next/link";
import { relativeTime } from "@/lib/date";
import { noteDisplayTitle, noteExcerpt } from "@/lib/notes";
import type { Note } from "@/lib/schemas";
import { PinIcon } from "./icons";

/**
 * A quick note as an interactive card: title, excerpt, relative time, pin cue.
 * `compact` trims the excerpt for side columns.
 */
export function NoteCard({ note, timeZone, compact = false }: { note: Note; timeZone: string; compact?: boolean }) {
  const excerpt = noteExcerpt(note);
  return (
    <Link
      href={`/notes/${note.id}`}
      prefetch={false}
      className="card-interactive enter flex h-full flex-col gap-1.5 p-4"
    >
      <div className="flex items-start gap-2">
        <h3 className="type-title min-w-0 flex-1 truncate">{noteDisplayTitle(note)}</h3>
        {note.pinned ? (
          <span className="mt-1 shrink-0 text-accent" title="Pinned">
            <PinIcon />
            <span className="sr-only">Pinned</span>
          </span>
        ) : null}
      </div>
      {excerpt ? (
        <p className={`type-body-sm text-on-surface-variant ${compact ? "line-clamp-2" : "line-clamp-4"}`}>{excerpt}</p>
      ) : null}
      <time dateTime={note.updatedAt} className="type-mono mt-auto pt-1 text-muted">
        {relativeTime(note.updatedAt, timeZone)}
      </time>
    </Link>
  );
}
