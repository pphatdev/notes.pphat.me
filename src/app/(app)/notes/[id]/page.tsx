import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChevronLeftIcon, PinIcon, TrashIcon } from "@/components/icons";
import { ApiError, api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { relativeTime } from "@/lib/date";
import { noteSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { deleteNote, saveNote, setNotePinned } from "../../actions";
import { NoteEditor } from "./note-editor";

export const metadata: Metadata = { title: "Note" };

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const note = await loadWithSession(`/notes/${id}`, async () => {
    try {
      return await api(`/notes/${id}`, noteSchema);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  });
  if (!note) notFound();
  const timeZone = await appTimeZone();

  return (
    <main className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/notes" prefetch={false} className="btn-secondary pl-2">
          <ChevronLeftIcon />
          Quick notes
        </Link>
        <span className="type-mono ml-2 hidden text-muted sm:inline">
          Created {relativeTime(note.createdAt, timeZone)}
        </span>

        <form action={setNotePinned.bind(null, note.id, !note.pinned)} className="ml-auto">
          <button type="submit" className="chip" aria-pressed={note.pinned}>
            <PinIcon className="size-3.5" />
            {note.pinned ? "Pinned" : "Pin note"}
          </button>
        </form>

        <details className="group relative">
          <summary
            className="btn-icon cursor-pointer list-none hover:text-error [&::-webkit-details-marker]:hidden"
            aria-label="Delete note"
            title="Delete note"
          >
            <TrashIcon />
          </summary>
          <form
            action={deleteNote.bind(null, note.id)}
            className="card enter absolute right-0 z-10 mt-2 w-64 space-y-3 p-4 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]"
          >
            <p className="type-body-sm">Delete this note? This can’t be undone.</p>
            <button
              type="submit"
              className="w-full rounded-lg bg-error px-3 py-2 text-sm font-medium text-on-error transition-opacity duration-120 ease-out hover:opacity-90"
            >
              Delete note
            </button>
          </form>
        </details>
      </div>

      {/* key: remount the editor (fresh defaults) when another note is opened */}
      <NoteEditor
        key={note.id}
        note={note}
        save={saveNote.bind(null, note.id)}
        lastEdited={relativeTime(note.updatedAt, timeZone)}
      />
    </main>
  );
}
