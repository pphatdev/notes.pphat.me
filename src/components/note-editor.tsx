"use client";

import { useActionState } from "react";
import type { SaveNoteState } from "@/lib/app-actions";
import type { Note } from "@/lib/schemas";

type SaveAction = (prev: SaveNoteState, formData: FormData) => Promise<SaveNoteState>;

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

/** `save` is bound to the note id (a server action signed in, browser-only signed out). */
export function NoteEditor({ note, save, lastEdited }: { note: Note; save: SaveAction; lastEdited: string }) {
  const [state, action, pending] = useActionState<SaveNoteState, FormData>(save, { savedAt: null, error: null });

  return (
    <form
      id="note-form"
      action={action}
      className="card enter transition-[border-color,box-shadow] duration-120 ease-out focus-within:border-border-strong"
    >
      <input
        name="title"
        defaultValue={note.title}
        placeholder="Untitled"
        maxLength={200}
        aria-label="Title"
        className="field-bare type-headline px-5 pt-5 pb-2 sm:px-8 sm:pt-7 sm:text-[32px] sm:leading-10"
      />
      <textarea
        name="content"
        defaultValue={note.content}
        placeholder="Write in Markdown…"
        aria-label="Content"
        rows={18}
        maxLength={50_000}
        autoFocus={!note.content}
        className="field-bare block min-h-[55dvh] resize-y px-5 pb-6 text-[15px] leading-7 sm:px-8"
      />
      <div className="flex items-center gap-3 border-t border-border-subtle bg-surface-low px-4 py-2.5 sm:px-6">
        <span className="type-mono min-w-0 flex-1 truncate text-muted" aria-live="polite">
          {state.error ? (
            <span className="text-error">{state.error}</span>
          ) : state.savedAt ? (
            `Saved at ${timeFormat.format(new Date(state.savedAt))}`
          ) : (
            `Edited ${lastEdited}`
          )}
        </span>
        <span className="type-label hidden items-center gap-1.5 text-muted sm:inline-flex">
          <kbd>⌘S</kbd>
        </span>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save note"}
        </button>
      </div>
    </form>
  );
}
