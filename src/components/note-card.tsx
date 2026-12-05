import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import { relativeTime } from "@/lib/date";
import { noteDisplayTitle, noteExcerpt, noteTags } from "@/lib/notes";
import type { Note } from "@/lib/schemas";
import { CopyButton } from "./copy-button";
import { PinFilledIcon, PinIcon } from "./icons";

/**
 * A quick note card: title + pin toggle, excerpt, then #tag, copy and relative time.
 * The title link stretches over the card; the pin and copy controls sit above it.
 */
export function NoteCard({
  note,
  timeZone,
  actions,
}: {
  note: Note;
  timeZone: string;
  actions: Pick<AppActions, "setNotePinned">;
}) {
  const excerpt = noteExcerpt(note);
  const tag = noteTags(note.content)[0];

  return (
    <article
      className={`card-interactive enter relative flex h-full flex-col p-5 focus-within:border-primary ${
        note.pinned ? "border-[color-mix(in_srgb,var(--primary)_35%,var(--border-subtle))]" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <h3 className="type-title min-w-0 flex-1 truncate">
          <Link href={`/notes/${note.id}`} prefetch={false} className="outline-none after:absolute after:inset-0 after:rounded-[20px]">
            {noteDisplayTitle(note)}
          </Link>
        </h3>
        <form action={actions.setNotePinned.bind(null, note.id, !note.pinned)} className="relative z-10 -mt-1 -mr-2">
          <button
            type="submit"
            className={`btn-icon size-8 ${note.pinned ? "text-primary" : ""}`}
            aria-label={note.pinned ? "Unpin note" : "Pin note"}
            aria-pressed={note.pinned}
            title={note.pinned ? "Unpin note" : "Pin note"}
          >
            {note.pinned ? <PinFilledIcon /> : <PinIcon />}
          </button>
        </form>
      </div>

      <div className="flex-1">
        {excerpt ? (
          <p className="mt-2 line-clamp-3 text-on-surface-variant">{excerpt}</p>
        ) : null}
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-border-subtle pt-3">
        {tag ? <span className="tag bg-surface-container text-on-surface-variant">#{tag}</span> : null}
        <span className="ml-auto flex items-center gap-1">
          <span className="relative z-10">
            <CopyButton text={note.content || note.title} label="Copy note" className="size-7" />
          </span>
          <time dateTime={note.updatedAt} className="type-mono text-muted">
            {relativeTime(note.updatedAt, timeZone)}
          </time>
        </span>
      </div>
    </article>
  );
}
