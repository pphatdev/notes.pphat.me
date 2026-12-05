import { z } from "zod";
import { isCalendarDate } from "./date";
import { type FolderColor, isFolderColor } from "./folders";
import { normalizeLinkInput } from "./links";
import { withTags } from "./notes";
import { LINK_CATEGORY_MAX, LINK_TITLE_MAX, LINK_URL_MAX, NOTE_CONTENT_MAX, NOTE_TITLE_MAX, TASK_TITLE_MAX } from "./schemas";

/**
 * Form parsing shared by the server actions (signed in) and the browser-only actions
 * (signed out), so both accept exactly the same input.
 */

export const dueDateSchema = z.string().refine(isCalendarDate, "Invalid date").nullable();

const newTaskInput = z.object({
  title: z.string().trim().min(1).max(TASK_TITLE_MAX),
  dueDate: z.preprocess((v) => (v === "" || v == null ? null : v), dueDateSchema),
});

/** Quick-add task, or null when there's nothing to add. */
export function parseNewTask(formData: FormData): { title: string; dueDate: string | null } | null {
  const parsed = newTaskInput.safeParse({ title: formData.get("title"), dueDate: formData.get("dueDate") });
  return parsed.success ? parsed.data : null;
}

const captureInput = z.object({
  title: z.string().trim().max(NOTE_TITLE_MAX),
  content: z.string().max(NOTE_CONTENT_MAX),
  tags: z.array(z.string().max(31)).max(12),
  pinned: z.boolean(),
});

/** Quick capture (title, body, chosen #tags, pin), or null when there's nothing to save. */
export function parseCapture(formData: FormData): { title: string; content: string; pinned: boolean } | null {
  const parsed = captureInput.safeParse({
    title: formData.get("title") ?? "",
    content: formData.get("content") ?? "",
    tags: formData.getAll("tags").map(String),
    pinned: formData.get("pinned") === "on",
  });
  if (!parsed.success) return null;
  const { title, tags, pinned } = parsed.data;
  const content = withTags(parsed.data.content, tags);
  if (!title && !content.trim()) return null;
  return { title, content, pinned };
}

const noteInput = z.object({
  title: z.string().trim().max(NOTE_TITLE_MAX),
  content: z.string().max(NOTE_CONTENT_MAX),
});

export const NOTE_LIMITS_ERROR = `Title up to ${NOTE_TITLE_MAX} characters, content up to ${NOTE_CONTENT_MAX}.`;

/** The note editor's fields, or null when they're too long. */
export function parseNoteSave(formData: FormData): { title: string; content: string } | null {
  const parsed = noteInput.safeParse({ title: formData.get("title") ?? "", content: formData.get("content") ?? "" });
  return parsed.success ? parsed.data : null;
}

const linkMeta = z.object({
  title: z.string().trim().max(LINK_TITLE_MAX),
  category: z.string().trim().max(LINK_CATEGORY_MAX),
});

/** A link's editable title and category; throws on over-long values (the inputs cap them). */
export function parseLinkMeta(formData: FormData): { title: string; category: string } {
  return linkMeta.parse({ title: formData.get("title") ?? "", category: formData.get("category") ?? "" });
}

/** The add-link form: a normalised http(s) URL plus title and category, or a message for the user. */
export function parseNewLink(formData: FormData): { url: string; title: string; category: string } | { error: string } {
  const url = normalizeLinkInput(String(formData.get("url") ?? "").slice(0, LINK_URL_MAX));
  if (!url) return { error: "Enter a web address, like hono.dev/docs." };
  const meta = linkMeta.safeParse({ title: formData.get("title") ?? "", category: formData.get("category") ?? "" });
  if (!meta.success) return { error: `Title up to ${LINK_TITLE_MAX} characters, category up to ${LINK_CATEGORY_MAX}.` };
  return { url, ...meta.data };
}

/** Folder colour picker: the folder name, and the colour (null = default). Throws on a bad name. */
export function parseFolderColor(category: string, formData: FormData): { name: string; color: FolderColor | null } {
  const name = z.string().trim().min(1).max(LINK_CATEGORY_MAX).parse(category);
  const value = formData.get("color");
  return { name, color: isFolderColor(value) ? value : null };
}

export const DUPLICATE_LINK_ERROR = "You already saved this bookmark.";
