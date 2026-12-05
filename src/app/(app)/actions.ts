"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError, api, apiNoContent } from "@/lib/api";
import type { AddLinkState, SaveNoteState } from "@/lib/app-actions";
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
} from "@/lib/inputs";
import { type ImportPayload, type ImportResult, importPayloadSchema, importResultSchema } from "@/lib/guest/import";
import {
  LINK_CATEGORY_MAX,
  LINK_ICON_MAX_BYTES,
  linkCategoriesSchema,
  linkSchema,
  noteSchema,
  taskSchema,
} from "@/lib/schemas";
import { runWithSession, signOut } from "@/lib/session";

const id = z.uuid();

// ---------------------------------------------------------------- tasks

export async function createTask(formData: FormData): Promise<void> {
  const input = parseNewTask(formData);
  if (!input) return; // empty quick-add: nothing to do
  await runWithSession(() => api("/tasks", taskSchema, { method: "POST", body: input }));
  revalidatePath("/");
  revalidatePath("/today");
}

export async function setTaskDone(taskId: string, done: boolean): Promise<void> {
  await runWithSession(() => api(`/tasks/${id.parse(taskId)}`, taskSchema, { method: "PATCH", body: { done } }));
  revalidatePath("/");
  revalidatePath("/today");
}

export async function moveTask(taskId: string, to: string | null): Promise<void> {
  const body = { dueDate: dueDateSchema.parse(to) };
  await runWithSession(() => api(`/tasks/${id.parse(taskId)}`, taskSchema, { method: "PATCH", body }));
  revalidatePath("/");
  revalidatePath("/today");
}

export async function deleteTask(taskId: string): Promise<void> {
  await runWithSession(() => apiNoContent(`/tasks/${id.parse(taskId)}`, { method: "DELETE" }));
  revalidatePath("/");
  revalidatePath("/today");
}

// ---------------------------------------------------------------- notes

/** Quick capture from the home page: optional title, body, chosen #tags and pin. */
export async function captureNote(formData: FormData): Promise<void> {
  const input = parseCapture(formData);
  if (!input) return; // nothing to save
  await runWithSession(() => api("/notes", noteSchema, { method: "POST", body: input }));
  revalidatePath("/");
  revalidatePath("/notes");
}

export async function createNote(): Promise<void> {
  const note = await runWithSession(() => api("/notes", noteSchema, { method: "POST", body: { title: "Untitled" } }));
  redirect(`/notes/${note.id}`);
}

export async function saveNote(noteId: string, _prev: SaveNoteState, formData: FormData): Promise<SaveNoteState> {
  const input = parseNoteSave(formData);
  if (!input) return { savedAt: null, error: NOTE_LIMITS_ERROR };
  try {
    const note = await runWithSession(() => api(`/notes/${id.parse(noteId)}`, noteSchema, { method: "PATCH", body: input }));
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

// ---------------------------------------------------------------- links

export async function addLink(_prev: AddLinkState, formData: FormData): Promise<AddLinkState> {
  const input = parseNewLink(formData);
  if ("error" in input) return { error: input.error, savedAt: 0 };
  try {
    await runWithSession(() => api("/links", linkSchema, { method: "POST", body: input }));
  } catch (err) {
    if (err instanceof ApiError) return { error: err.status === 409 ? DUPLICATE_LINK_ERROR : err.message, savedAt: 0 };
    throw err;
  }
  revalidatePath("/links");
  revalidatePath("/");
  return { error: null, savedAt: Date.now() };
}

export async function updateLink(linkId: string, formData: FormData): Promise<void> {
  const meta = parseLinkMeta(formData);
  await runWithSession(() => api(`/links/${id.parse(linkId)}`, linkSchema, { method: "PATCH", body: meta }));
  revalidatePath("/links");
  revalidatePath("/");
}

export async function setLinkPinned(linkId: string, pinned: boolean): Promise<void> {
  await runWithSession(() => api(`/links/${id.parse(linkId)}`, linkSchema, { method: "PATCH", body: { pinned } }));
  revalidatePath("/links");
  revalidatePath("/");
}

export async function deleteLink(linkId: string): Promise<void> {
  await runWithSession(() => apiNoContent(`/links/${id.parse(linkId)}`, { method: "DELETE" }));
  revalidatePath("/links");
  revalidatePath("/");
}

/**
 * Change a link's icon from the icon page. `mode` is auto | tech | upload:
 * tech takes `techId`, upload takes `file` (PNG, JPEG, GIF, WebP or ICO, max 64 KB;
 * the API checks the bytes and commits them to the GitHub assets repo). Errors go back
 * to the page as ?error=.
 */
export async function setLinkIcon(linkId: string, formData: FormData): Promise<void> {
  const linkKey = id.parse(linkId);
  const page = `/links/${linkKey}/icon`;
  const mode = formData.get("mode");

  try {
    if (mode === "auto") {
      await runWithSession(() => api(`/links/${linkKey}`, linkSchema, { method: "PATCH", body: { icon: { kind: "auto" } } }));
    } else if (mode === "tech") {
      const techId = z.coerce.number().int().positive().parse(formData.get("techId"));
      await runWithSession(() => api(`/links/${linkKey}`, linkSchema, { method: "PATCH", body: { icon: { kind: "tech", techId } } }));
    } else if (mode === "upload") {
      const file = formData.get("file");
      if (!(file instanceof File) || file.size === 0) redirect(`${page}?error=missing`);
      if (file.size > LINK_ICON_MAX_BYTES) redirect(`${page}?error=size`);
      const body = await file.arrayBuffer();
      await runWithSession(() =>
        api(`/links/${linkKey}/icon`, linkSchema, {
          method: "PUT",
          raw: { body, contentType: file.type || "application/octet-stream" },
        }),
      );
    } else {
      redirect(page);
    }
  } catch (err) {
    if (err instanceof ApiError) {
      const code = { 413: "size", 422: mode === "upload" ? "type" : "tech", 503: "disabled", 502: "storage" }[err.status];
      if (code) redirect(`${page}?error=${code}`);
    }
    throw err;
  }

  revalidatePath("/links");
  revalidatePath("/");
  redirect("/links");
}

/** Set a folder's colour; an empty or unknown value resets it to the default. */
export async function setFolderColor(category: string, formData: FormData): Promise<void> {
  const body = parseFolderColor(category, formData);
  await runWithSession(() => api("/links/categories", linkCategoriesSchema, { method: "PATCH", body }));
  revalidatePath("/links");
  revalidatePath("/");
}

/** Pin or unpin a folder: pinned folders are listed first. */
export async function setFolderPinned(category: string, pinned: boolean): Promise<void> {
  const name = category.trim().slice(0, LINK_CATEGORY_MAX);
  if (!name) return;
  await runWithSession(() => api("/links/categories", linkCategoriesSchema, { method: "PATCH", body: { name, pinned: pinned === true } }));
  revalidatePath("/links");
  revalidatePath("/");
}

// ---------------------------------------------------------------- import

export type ImportOutcome = { ok: true; result: ImportResult } | { ok: false; error: string };

/**
 * Import one batch of this browser's signed-out data into the account (see lib/guest/import.ts
 * for how batches are cut). The API writes a batch in one transaction.
 */
export async function importGuestData(payload: ImportPayload): Promise<ImportOutcome> {
  const parsed = importPayloadSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Some of this browser's data couldn't be read." };
  try {
    const result = await runWithSession(() => api("/import", importResultSchema, { method: "POST", body: parsed.data }));
    revalidatePath("/", "layout");
    return { ok: true, result };
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    if (err.status === 429) return { ok: false, error: "Too many requests. Wait a minute, then import the rest." };
    return { ok: false, error: err.message };
  }
}

// ---------------------------------------------------------------- session

export async function signOutAction(): Promise<void> {
  await signOut();
  redirect("/login");
}
