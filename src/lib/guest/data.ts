import { z } from "zod";
import { isCalendarDate } from "../date";
import { type FolderColor, isFolderColor } from "../folders";
import { normalizeLinkInput } from "../links";
import {
  LINK_CATEGORY_MAX,
  LINK_TITLE_MAX,
  NOTE_CONTENT_MAX,
  NOTE_TITLE_MAX,
  TASK_TITLE_MAX,
  type Link,
  type Note,
  type Task,
} from "../schemas";

/**
 * Signed-out data, kept in this browser's localStorage. Pure functions only (no
 * browser APIs), mirroring the API's validation, filters and sort orders so the
 * pages behave the same signed in or out. Persistence lives in ./store.ts.
 */

export const GUEST_STORAGE_KEY = "notes.guest.v1";

export type GuestTask = Omit<Task, "overdue">;

export interface GuestData {
  /** Last write (ISO), "" when nothing was ever saved. */
  savedAt: string;
  notes: Note[];
  tasks: GuestTask[];
  links: Link[];
  /** Folder (category) → colour; only overrides are stored. */
  folderColors: Record<string, FolderColor>;
  /** Pinned folder (category) names. */
  folderPins: string[];
}

export const EMPTY_GUEST_DATA: GuestData = Object.freeze({ savedAt: "", notes: [], tasks: [], links: [], folderColors: {}, folderPins: [] }) as GuestData;

// ---------------------------------------------------------------- reading

const timestamp = z.string().refine((v) => Number.isFinite(Date.parse(v)));

const storedNote = z.object({
  id: z.string().min(1),
  title: z.string().max(NOTE_TITLE_MAX),
  content: z.string().max(NOTE_CONTENT_MAX),
  pinned: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const storedTask = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(TASK_TITLE_MAX),
  dueDate: z.string().refine(isCalendarDate).nullable(),
  done: z.boolean(),
  doneAt: timestamp.nullable(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const storedLink = z.object({
  id: z.string().min(1),
  // Same rule as the add-link form, so a hand-edited entry can't become a javascript: href.
  url: z.string().refine((v) => normalizeLinkInput(v) === v),
  title: z.string().max(LINK_TITLE_MAX),
  category: z.string().max(LINK_CATEGORY_MAX),
  pinned: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

/** Valid items only: one bad entry (hand-edited, older format) never loses the rest. */
function items<T>(value: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    const r = schema.safeParse(v);
    return r.success ? [r.data] : [];
  });
}

/** Parse what's in localStorage (any shape, or nothing) into GuestData. */
export function parseGuestData(raw: string | null): GuestData {
  if (!raw) return EMPTY_GUEST_DATA;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return EMPTY_GUEST_DATA;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return EMPTY_GUEST_DATA;
  const v = value as Record<string, unknown>;

  const folderColors: Record<string, FolderColor> = {};
  if (v.folderColors && typeof v.folderColors === "object" && !Array.isArray(v.folderColors)) {
    for (const [name, color] of Object.entries(v.folderColors)) {
      if (name.trim() && name.length <= LINK_CATEGORY_MAX && isFolderColor(color)) folderColors[name] = color;
    }
  }

  const folderPins = Array.isArray(v.folderPins)
    ? [...new Set(v.folderPins.filter((n): n is string => typeof n === "string" && n.trim() !== "" && n.length <= LINK_CATEGORY_MAX))]
    : [];

  return {
    savedAt: typeof v.savedAt === "string" ? v.savedAt : "",
    notes: items(v.notes, storedNote),
    tasks: items(v.tasks, storedTask),
    links: items(v.links, storedLink).map((l) => ({ ...l, icon: { kind: "auto" as const } })),
    folderColors,
    folderPins,
  };
}

export function guestCounts(d: GuestData): { notes: number; tasks: number; links: number } {
  return { notes: d.notes.length, tasks: d.tasks.length, links: d.links.length };
}

export function hasGuestData(d: GuestData): boolean {
  return d.notes.length + d.tasks.length + d.links.length + Object.keys(d.folderColors).length > 0;
}

// ---------------------------------------------------------------- queries

export interface Page<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

function paginate<T>(rows: T[], page: number, limit: number): Page<T> {
  const total = rows.length;
  return { data: rows.slice((page - 1) * limit, page * limit), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

/** Case-insensitive substring match, like the API's LIKE '%…%'. */
const contains = (haystack: string, needle: string) => haystack.toLowerCase().includes(needle.toLowerCase());

/** Pinned first, then most recently edited (API: notes list). */
export function listNotes(d: GuestData, { search, pinned, page = 1, limit = 24 }: { search?: string; pinned?: boolean; page?: number; limit?: number }): Page<Note> {
  const rows = d.notes
    .filter((n) => (!search || contains(n.title, search) || contains(n.content, search)) && (pinned === undefined || n.pinned === pinned))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  return paginate(rows, page, limit);
}

export function findNote(d: GuestData, id: string): Note | null {
  return d.notes.find((n) => n.id === id) ?? null;
}

/** Pinned first, then newest added (API: links list). */
export function listLinks(d: GuestData, { search, category, page = 1, limit = 100 }: { search?: string; category?: string; page?: number; limit?: number }): Page<Link> {
  const rows = d.links
    .filter(
      (l) =>
        (!search || contains(l.title, search) || contains(l.url, search) || contains(l.category, search)) &&
        (category === undefined || l.category === category),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  return paginate(rows, page, limit);
}

/** Non-empty categories with counts, colours and pins, A–Z ignoring case (API: links/categories). */
export function linkCategories(d: GuestData): { name: string; count: number; color: FolderColor | null; pinned: boolean }[] {
  const counts = new Map<string, number>();
  for (const l of d.links) if (l.category) counts.set(l.category, (counts.get(l.category) ?? 0) + 1);
  return [...counts.entries()]
    .sort(([a], [b]) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map(([name, count]) => ({ name, count, color: d.folderColors[name] ?? null, pinned: d.folderPins.includes(name) }));
}

const taskOrder = (a: GuestTask, b: GuestTask) =>
  Number(a.done) - Number(b.done) ||
  Number(a.dueDate === null) - Number(b.dueDate === null) ||
  (a.dueDate ?? "").localeCompare(b.dueDate ?? "") ||
  a.createdAt.localeCompare(b.createdAt);

/** Day view: tasks planned for `date`, plus open ones carried over from earlier days (API: tasks?date=). */
export function dayTasks(d: GuestData, date: string): Task[] {
  return d.tasks
    .filter((t) => t.dueDate === date || (!t.done && t.dueDate !== null && t.dueDate < date))
    .sort(taskOrder)
    .map((t) => ({ ...t, overdue: !t.done && t.dueDate !== null && t.dueDate < date }));
}

/** Open tasks without a date (API: tasks?inbox=true&status=open). */
export function inboxTasks(d: GuestData): Task[] {
  return d.tasks
    .filter((t) => t.dueDate === null && !t.done)
    .sort(taskOrder)
    .map((t) => ({ ...t, overdue: false }));
}

// ---------------------------------------------------------------- changes
// Each returns new data (never mutates) stamped with `now`.

const stamp = (d: GuestData, now: string, change: Partial<GuestData>): GuestData => ({ ...d, ...change, savedAt: now });

export function addTask(d: GuestData, input: { title: string; dueDate: string | null }, now: string, id: string): GuestData {
  const task: GuestTask = { id, title: input.title.trim(), dueDate: input.dueDate, done: false, doneAt: null, createdAt: now, updatedAt: now };
  return stamp(d, now, { tasks: [...d.tasks, task] });
}

export function patchTask(d: GuestData, id: string, patch: { done?: boolean; dueDate?: string | null }, now: string): GuestData {
  return stamp(d, now, {
    tasks: d.tasks.map((t) => {
      if (t.id !== id) return t;
      const next = { ...t, updatedAt: now };
      if (patch.dueDate !== undefined) next.dueDate = patch.dueDate;
      if (patch.done !== undefined) {
        next.done = patch.done;
        // Like the API: keep the first completion time when re-marked done.
        next.doneAt = patch.done ? (t.doneAt ?? now) : null;
      }
      return next;
    }),
  });
}

export function removeTask(d: GuestData, id: string, now: string): GuestData {
  return stamp(d, now, { tasks: d.tasks.filter((t) => t.id !== id) });
}

export function addNote(d: GuestData, input: { title: string; content: string; pinned: boolean }, now: string, id: string): GuestData {
  const note: Note = { id, title: input.title.trim(), content: input.content, pinned: input.pinned, createdAt: now, updatedAt: now };
  return stamp(d, now, { notes: [...d.notes, note] });
}

export function patchNote(d: GuestData, id: string, patch: { title?: string; content?: string; pinned?: boolean }, now: string): GuestData {
  return stamp(d, now, {
    notes: d.notes.map((n) =>
      n.id === id
        ? {
            ...n,
            ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
            ...(patch.content !== undefined ? { content: patch.content } : {}),
            ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
            updatedAt: now,
          }
        : n,
    ),
  });
}

export function removeNote(d: GuestData, id: string, now: string): GuestData {
  return stamp(d, now, { notes: d.notes.filter((n) => n.id !== id) });
}

/** Null when the URL is already saved (the API answers 409). */
export function addLink(d: GuestData, input: { url: string; title: string; category: string }, now: string, id: string): GuestData | null {
  if (d.links.some((l) => l.url === input.url)) return null;
  const link: Link = {
    id,
    url: input.url,
    title: input.title.trim(),
    category: input.category.trim(),
    pinned: false,
    icon: { kind: "auto" },
    createdAt: now,
    updatedAt: now,
  };
  return stamp(d, now, { links: [...d.links, link] });
}

export function patchLink(d: GuestData, id: string, patch: { title?: string; category?: string; pinned?: boolean }, now: string): GuestData {
  return stamp(d, now, {
    links: d.links.map((l) =>
      l.id === id
        ? {
            ...l,
            ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
            ...(patch.category !== undefined ? { category: patch.category.trim() } : {}),
            ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
            updatedAt: now,
          }
        : l,
    ),
  });
}

export function removeLink(d: GuestData, id: string, now: string): GuestData {
  return stamp(d, now, { links: d.links.filter((l) => l.id !== id) });
}

/** Set a folder's colour; null resets it. Ignored for a folder with no links (API: 404). */
export function setFolderColor(d: GuestData, name: string, color: FolderColor | null, now: string): GuestData {
  if (!d.links.some((l) => l.category === name)) return d;
  const folderColors = { ...d.folderColors };
  if (color) folderColors[name] = color;
  else delete folderColors[name];
  return stamp(d, now, { folderColors });
}

/** Pin or unpin a folder. Ignored for a folder with no links (API: 404). */
export function setFolderPinned(d: GuestData, name: string, pinned: boolean, now: string): GuestData {
  if (!d.links.some((l) => l.category === name)) return d;
  const rest = d.folderPins.filter((n) => n !== name);
  return stamp(d, now, { folderPins: pinned ? [...rest, name] : rest });
}
