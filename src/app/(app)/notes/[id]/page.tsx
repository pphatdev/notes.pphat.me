import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, api } from "@/lib/api";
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

  return (
    <main>
      <div className="mb-4 flex items-center gap-2">
        <Link href="/notes" prefetch={false} className="btn-ghost">
          ← Notes
        </Link>
        <form action={setNotePinned.bind(null, note.id, !note.pinned)} className="ml-auto">
          <button type="submit" className="btn-ghost">
            {note.pinned ? "Unpin" : "Pin"}
          </button>
        </form>
        <details className="relative">
          <summary className="btn-ghost cursor-pointer list-none hover:text-danger">Delete</summary>
          <form
            action={deleteNote.bind(null, note.id)}
            className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-border bg-surface p-3 shadow-lg"
          >
            <p className="mb-2 text-sm">Delete this note? This can’t be undone.</p>
            <button type="submit" className="w-full rounded-md bg-danger px-3 py-1.5 text-sm font-medium text-white">
              Delete note
            </button>
          </form>
        </details>
      </div>

      {/* key: remount the editor (fresh defaults) when another note is opened */}
      <NoteEditor key={note.id} note={note} save={saveNote.bind(null, note.id)} />
    </main>
  );
}
