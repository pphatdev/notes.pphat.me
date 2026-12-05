"use client";

import { useActionState } from "react";
import type { SaveNoteState } from "../../actions";
import type { Note } from "@/lib/schemas";

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

type SaveAction = (prev: SaveNoteState, formData: FormData) => Promise<SaveNoteState>;

/** `save` is bound to the note id on the server (see page.tsx). */
export function NoteEditor({ note, save }: { note: Note; save: SaveAction }) {
  const [state, action, pending] = useActionState<SaveNoteState, FormData>(save, {
    savedAt: null,
    error: null,
  });

  return (
    <form id="note-form" action={action} className="space-y-3">
      <input
        name="title"
        defaultValue={note.title}
        placeholder="Title"
        maxLength={200}
        aria-label="Title"
        className="w-full bg-transparent text-2xl font-semibold tracking-tight outline-none placeholder:text-muted"
      />
      <textarea
        name="content"
        defaultValue={note.content}
        placeholder="Write in Markdown…"
        aria-label="Content"
        rows={18}
        maxLength={50_000}
        autoFocus={!note.content}
        className="field min-h-[50dvh] resize-y font-mono text-sm leading-relaxed"
      />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary text-sm">
          {pending ? "Saving…" : "Save"}
        </button>
        <span className="text-xs text-muted" aria-live="polite">
          {state.error ? (
            <span className="text-danger">{state.error}</span>
          ) : state.savedAt ? (
            `Saved at ${timeFormat.format(new Date(state.savedAt))}`
          ) : (
            <>
              <kbd>⌘/Ctrl</kbd>+<kbd>S</kbd> to save
            </>
          )}
        </span>
      </div>
    </form>
  );
}
