"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError, api, apiNoContent } from "@/lib/api";
import { isCalendarDate } from "@/lib/date";
import { NOTE_CONTENT_MAX, NOTE_TITLE_MAX, TASK_TITLE_MAX, noteSchema, taskSchema } from "@/lib/schemas";
import { runWithSession, signOut } from "@/lib/session";

const id = z.uuid();
const dueDate = z.string().refine(isCalendarDate, "Invalid date").nullable();

// ---------------------------------------------------------------- tasks

const newTaskInput = z.object({
  title: z.string().trim().min(1).max(TASK_TITLE_MAX),
  dueDate: z.preprocess((v) => (v === "" || v == null ? null : v), dueDate),
});

export async function createTask(formData: FormData): Promise<void> {
  const parsed = newTaskInput.safeParse({ title: formData.get("title"), dueDate: formData.get("dueDate") });
  if (!parsed.success) return; // empty quick-add: nothing to do
  await runWithSession(() => api("/tasks", taskSchema, { method: "POST", body: parsed.data }));
  revalidatePath("/");
}

export async function setTaskDone(taskId: string, done: boolean): Promise<void> {
  await runWithSession(() => api(`/tasks/${id.parse(taskId)}`, taskSchema, { method: "PATCH", body: { done } }));
  revalidatePath("/");
}

export async function moveTask(taskId: string, to: string | null): Promise<void> {
  const body = { dueDate: dueDate.parse(to) };
  await runWithSession(() => api(`/tasks/${id.parse(taskId)}`, taskSchema, { method: "PATCH", body }));
  revalidatePath("/");
}

export async function deleteTask(taskId: string): Promise<void> {
  await runWithSession(() => apiNoContent(`/tasks/${id.parse(taskId)}`, { method: "DELETE" }));
  revalidatePath("/");
}

// ---------------------------------------------------------------- notes

const noteInput = z.object({
  title: z.string().trim().max(NOTE_TITLE_MAX),
  content: z.string().max(NOTE_CONTENT_MAX),
});

/** Quick capture from the Today page: content only, title derived on display. */
export async function captureNote(formData: FormData): Promise<void> {
  const content = z.string().max(NOTE_CONTENT_MAX).safeParse(formData.get("content"));
  if (!content.success || !content.data.trim()) return;
  await runWithSession(() => api("/notes", noteSchema, { method: "POST", body: { content: content.data } }));
  revalidatePath("/");
  revalidatePath("/notes");
}

export async function createNote(): Promise<void> {
  const note = await runWithSession(() => api("/notes", noteSchema, { method: "POST", body: { title: "Untitled" } }));
  redirect(`/notes/${note.id}`);
}

export interface SaveNoteState {
  savedAt: string | null;
  error: string | null;
}

export async function saveNote(noteId: string, _prev: SaveNoteState, formData: FormData): Promise<SaveNoteState> {
  const parsed = noteInput.safeParse({ title: formData.get("title") ?? "", content: formData.get("content") ?? "" });
  if (!parsed.success) {
    return { savedAt: null, error: `Title up to ${NOTE_TITLE_MAX} characters, content up to ${NOTE_CONTENT_MAX}.` };
  }
  try {
    const note = await runWithSession(() =>
      api(`/notes/${id.parse(noteId)}`, noteSchema, { method: "PATCH", body: parsed.data }),
    );
    revalidatePath("/notes");
    revalidatePath("/");
    return { savedAt: note.updatedAt, error: null };
  } catch (err) {
    if (err instanceof ApiError) return { savedAt: null, error: err.message };
    throw err;
  }
}

export async function setNotePinned(noteId: string, pinned: boolean): Promise<void> {
  await runWithSession(() => api(`/notes/${id.parse(noteId)}`, noteSchema, { method: "PATCH", body: { pinned } }));
  revalidatePath(`/notes/${noteId}`);
  revalidatePath("/notes");
  revalidatePath("/");
}

export async function deleteNote(noteId: string): Promise<void> {
  await runWithSession(() => apiNoContent(`/notes/${id.parse(noteId)}`, { method: "DELETE" }));
  revalidatePath("/notes");
  revalidatePath("/");
  redirect("/notes");
}

// ---------------------------------------------------------------- session

export async function signOutAction(): Promise<void> {
  await signOut();
  redirect("/login");
}
