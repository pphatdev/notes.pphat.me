/**
 * What the pages can do, independent of where the data lives. Signed in, these are the
 * server actions in app/(app)/actions.ts (the API); signed out, the browser-only versions
 * in lib/guest/actions.ts (localStorage). Views take an `AppActions` and work with either.
 */

export interface SaveNoteState {
  savedAt: string | null;
  error: string | null;
}

export interface AddLinkState {
  error: string | null;
  /** Bumped on success so the form can reset itself. */
  savedAt: number;
}

export interface AppActions {
  createTask(formData: FormData): Promise<void>;
  setTaskDone(taskId: string, done: boolean): Promise<void>;
  moveTask(taskId: string, to: string | null): Promise<void>;
  deleteTask(taskId: string): Promise<void>;

  captureNote(formData: FormData): Promise<void>;
  createNote(): Promise<void>;
  saveNote(noteId: string, prev: SaveNoteState, formData: FormData): Promise<SaveNoteState>;
  setNotePinned(noteId: string, pinned: boolean): Promise<void>;
  deleteNote(noteId: string): Promise<void>;

  addLink(prev: AddLinkState, formData: FormData): Promise<AddLinkState>;
  updateLink(linkId: string, formData: FormData): Promise<void>;
  setLinkPinned(linkId: string, pinned: boolean): Promise<void>;
  deleteLink(linkId: string): Promise<void>;
  setFolderColor(category: string, formData: FormData): Promise<void>;
  setFolderPinned(category: string, pinned: boolean): Promise<void>;
}

/** Signed out: data lives in this browser, and server-only extras (site logos, custom icons) are off. */
export interface ViewMode {
  guest: boolean;
}
