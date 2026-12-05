import { useRouter } from "next/navigation";
import { useMemo } from "react";
import type { AppActions } from "../app-actions";
import {
  DUPLICATE_LINK_ERROR,
  NOTE_LIMITS_ERROR,
  dueDateSchema,
  parseCapture,
  parseFolderColor,
  parseLinkMeta,
  parseNewLink,
  parseNewTask,
  parseNoteSave,
} from "../inputs";
import {
  addLink,
  addNote,
  addTask,
  findNote,
  patchLink,
  patchNote,
  patchTask,
  removeLink,
  removeNote,
  removeTask,
  setFolderColor,
  setFolderPinned,
} from "./data";
import { GuestStorageError, getGuestSnapshot, updateGuest } from "./store";

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

/**
 * The signed-out counterpart of app/(app)/actions.ts: same inputs and messages, but the
 * data stays in this browser. Storage errors on fire-and-forget actions reach the
 * error boundary; the editor and add-link form show them inline.
 */
export function useGuestActions(): AppActions {
  const router = useRouter();

  return useMemo<AppActions>(
    () => ({
      async createTask(formData) {
        const input = parseNewTask(formData);
        if (input) updateGuest((d) => addTask(d, input, now(), newId()));
      },
      async setTaskDone(taskId, done) {
        updateGuest((d) => patchTask(d, taskId, { done }, now()));
      },
      async moveTask(taskId, to) {
        const dueDate = dueDateSchema.parse(to);
        updateGuest((d) => patchTask(d, taskId, { dueDate }, now()));
      },
      async deleteTask(taskId) {
        updateGuest((d) => removeTask(d, taskId, now()));
      },

      async captureNote(formData) {
        const input = parseCapture(formData);
        if (input) updateGuest((d) => addNote(d, input, now(), newId()));
      },
      async createNote() {
        const id = newId();
        updateGuest((d) => addNote(d, { title: "Untitled", content: "", pinned: false }, now(), id));
        router.push(`/notes/${id}`);
      },
      async saveNote(noteId, _prev, formData) {
        const input = parseNoteSave(formData);
        if (!input) return { savedAt: null, error: NOTE_LIMITS_ERROR };
        if (!findNote(getGuestSnapshot(), noteId)) return { savedAt: null, error: "This note was deleted." };
        try {
          const at = now();
          updateGuest((d) => patchNote(d, noteId, input, at));
          return { savedAt: at, error: null };
        } catch (err) {
          if (err instanceof GuestStorageError) return { savedAt: null, error: err.message };
          throw err;
        }
      },
      async setNotePinned(noteId, pinned) {
        updateGuest((d) => patchNote(d, noteId, { pinned }, now()));
      },
      async deleteNote(noteId) {
        updateGuest((d) => removeNote(d, noteId, now()));
        router.push("/notes");
      },

      async addLink(_prev, formData) {
        const input = parseNewLink(formData);
        if ("error" in input) return { error: input.error, savedAt: 0 };
        try {
          let duplicate = false;
          updateGuest((d) => {
            const next = addLink(d, input, now(), newId());
            duplicate = next === null;
            return next ?? d;
          });
          return duplicate ? { error: DUPLICATE_LINK_ERROR, savedAt: 0 } : { error: null, savedAt: Date.now() };
        } catch (err) {
          if (err instanceof GuestStorageError) return { error: err.message, savedAt: 0 };
          throw err;
        }
      },
      async updateLink(linkId, formData) {
        const meta = parseLinkMeta(formData);
        updateGuest((d) => patchLink(d, linkId, meta, now()));
      },
      async setLinkPinned(linkId, pinned) {
        updateGuest((d) => patchLink(d, linkId, { pinned }, now()));
      },
      async deleteLink(linkId) {
        updateGuest((d) => removeLink(d, linkId, now()));
      },
      async setFolderColor(category, formData) {
        const { name, color } = parseFolderColor(category, formData);
        updateGuest((d) => setFolderColor(d, name, color, now()));
      },
      async setFolderPinned(category, pinned) {
        const name = category.trim();
        updateGuest((d) => setFolderPinned(d, name, pinned, now()));
      },
    }),
    [router],
  );
}
