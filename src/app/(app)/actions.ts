"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError, api, apiNoContent } from "@/lib/api";
import { isCalendarDate } from "@/lib/date";
import { isFolderColor } from "@/lib/folders";
import { normalizeLinkInput } from "@/lib/links";
import { withTags } from "@/lib/notes";
import {
  LINK_CATEGORY_MAX,
  LINK_ICON_MAX_BYTES,
  LINK_TITLE_MAX,
  LINK_URL_MAX,
  NOTE_CONTENT_MAX,
  linkCategoriesSchema,
  NOTE_TITLE_MAX,
  TASK_TITLE_MAX,
  linkSchema,
  noteSchema,
  taskSchema,
} from "@/lib/schemas";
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
  revalidatePath("/today");
}

export async function setTaskDone(taskId: string, done: boolean): Promise<void> {
  await runWithSession(() => api(`/tasks/${id.parse(taskId)}`, taskSchema, { method: "PATCH", body: { done } }));
  revalidatePath("/");
  revalidatePath("/today");
}

export async function moveTask(taskId: string, to: string | null): Promise<void> {
  const body = { dueDate: dueDate.parse(to) };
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

const noteInput = z.object({
  title: z.string().trim().max(NOTE_TITLE_MAX),
  content: z.string().max(NOTE_CONTENT_MAX),
});

const captureInput = z.object({
  title: z.string().trim().max(NOTE_TITLE_MAX),
  content: z.string().max(NOTE_CONTENT_MAX),
  tags: z.array(z.string().max(31)).max(12),
  pinned: z.boolean(),
});

/** Quick capture from the home page: optional title, body, chosen #tags and pin. */
export async function captureNote(formData: FormData): Promise<void> {
  const parsed = captureInput.safeParse({
    title: formData.get("title") ?? "",
    content: formData.get("content") ?? "",
    tags: formData.getAll("tags").map(String),
    pinned: formData.get("pinned") === "on",
  });
  if (!parsed.success) return;
  const { title, tags, pinned } = parsed.data;
  const content = withTags(parsed.data.content, tags);
  if (!title && !content.trim()) return; // nothing to save
  await runWithSession(() => api("/notes", noteSchema, { method: "POST", body: { title, content, pinned } }));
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

// ---------------------------------------------------------------- links

const linkMeta = z.object({
  title: z.string().trim().max(LINK_TITLE_MAX),
  category: z.string().trim().max(LINK_CATEGORY_MAX),
});

export interface AddLinkState {
  error: string | null;
  /** Bumped on success so the form can reset itself. */
  savedAt: number;
}

export async function addLink(_prev: AddLinkState, formData: FormData): Promise<AddLinkState> {
  const url = normalizeLinkInput(String(formData.get("url") ?? "").slice(0, LINK_URL_MAX));
  if (!url) return { error: "Enter a web address, like hono.dev/docs.", savedAt: 0 };
  const meta = linkMeta.safeParse({ title: formData.get("title") ?? "", category: formData.get("category") ?? "" });
  if (!meta.success) {
    return { error: `Title up to ${LINK_TITLE_MAX} characters, category up to ${LINK_CATEGORY_MAX}.`, savedAt: 0 };
  }
  try {
    await runWithSession(() => api("/links", linkSchema, { method: "POST", body: { url, ...meta.data } }));
  } catch (err) {
    if (err instanceof ApiError) return { error: err.status === 409 ? "You already saved this link." : err.message, savedAt: 0 };
    throw err;
  }
  revalidatePath("/links");
  revalidatePath("/");
  return { error: null, savedAt: Date.now() };
}

export async function updateLink(linkId: string, formData: FormData): Promise<void> {
  const meta = linkMeta.parse({ title: formData.get("title") ?? "", category: formData.get("category") ?? "" });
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
  const name = z.string().trim().min(1).max(LINK_CATEGORY_MAX).parse(category);
  const value = formData.get("color");
  const color = isFolderColor(value) ? value : null;
  await runWithSession(() => api("/links/categories", linkCategoriesSchema, { method: "PATCH", body: { name, color } }));
  revalidatePath("/links");
}

// ---------------------------------------------------------------- session

export async function signOutAction(): Promise<void> {
  await signOut();
  redirect("/login");
}
