import { z } from "zod";
import { dueDateSchema } from "../inputs";
import { FOLDER_COLORS } from "../folders";
import {
  LINK_CATEGORY_MAX,
  LINK_TITLE_MAX,
  LINK_URL_MAX,
  NOTE_CONTENT_MAX,
  NOTE_TITLE_MAX,
  TASK_TITLE_MAX,
} from "../schemas";
import type { GuestData } from "./data";

/**
 * Moving signed-out data into an account: POST /v1/api/import, one transaction per batch.
 * Batches stay under the API's 100 KB body limit and per-request item caps; folder
 * colours go in the last batch, after the links whose folders they colour.
 */

/** Below the API's 100 KB body limit, leaving room for the envelope. */
export const IMPORT_BATCH_BYTES = 90_000;
/** Per-request caps (the API's IMPORT_MAX). */
export const IMPORT_MAX = { notes: 200, tasks: 500, links: 500, folderColors: 100 } as const;

const time = z.string().max(40);

export const importPayloadSchema = z.object({
  notes: z
    .array(z.object({ title: z.string().max(NOTE_TITLE_MAX), content: z.string().max(NOTE_CONTENT_MAX), pinned: z.boolean(), createdAt: time, updatedAt: time }))
    .max(IMPORT_MAX.notes),
  tasks: z
    .array(
      z.object({
        title: z.string().min(1).max(TASK_TITLE_MAX),
        dueDate: dueDateSchema,
        done: z.boolean(),
        doneAt: time.nullable(),
        createdAt: time,
        updatedAt: time,
      }),
    )
    .max(IMPORT_MAX.tasks),
  links: z
    .array(
      z.object({
        url: z.string().max(LINK_URL_MAX),
        title: z.string().max(LINK_TITLE_MAX),
        category: z.string().max(LINK_CATEGORY_MAX),
        pinned: z.boolean(),
        createdAt: time,
        updatedAt: time,
      }),
    )
    .max(IMPORT_MAX.links),
  folderColors: z.array(z.object({ name: z.string().min(1).max(LINK_CATEGORY_MAX), color: z.enum(FOLDER_COLORS) })).max(IMPORT_MAX.folderColors),
});
export type ImportPayload = z.infer<typeof importPayloadSchema>;

export const importResultSchema = z.object({
  imported: z.object({ notes: z.number(), tasks: z.number(), links: z.number(), folderColors: z.number() }),
  skipped: z.object({ links: z.number() }),
});
export type ImportResult = z.infer<typeof importResultSchema>;

export interface ImportBatch {
  payload: ImportPayload;
  /** Guest ids in this batch, removed from the browser once it's imported. */
  ids: { notes: string[]; tasks: string[]; links: string[] };
  /** Whether this batch carries the folder colours. */
  colors: boolean;
}

type Kind = "notes" | "tasks" | "links";
type Item = { kind: Kind; id: string; body: ImportPayload[Kind][number] };

const encoder = new TextEncoder();
const bytes = (value: unknown) => encoder.encode(JSON.stringify(value)).length;

const emptyBatch = (): ImportBatch => ({
  payload: { notes: [], tasks: [], links: [], folderColors: [] },
  ids: { notes: [], tasks: [], links: [] },
  colors: false,
});

/**
 * Cut guest data into import batches. Links go first, oldest first, so newest stays newest.
 * An item too large for any batch (a note over ~90 KB) is left out and counted in `tooLarge`.
 */
export function importBatches(d: GuestData, maxBytes = IMPORT_BATCH_BYTES): { batches: ImportBatch[]; tooLarge: number } {
  const oldestFirst = <T extends { createdAt: string }>(rows: T[]) => [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const items: Item[] = [
    ...oldestFirst(d.links).map((l): Item => ({
      kind: "links",
      id: l.id,
      body: { url: l.url, title: l.title, category: l.category, pinned: l.pinned, createdAt: l.createdAt, updatedAt: l.updatedAt },
    })),
    ...oldestFirst(d.notes).map((n): Item => ({
      kind: "notes",
      id: n.id,
      body: { title: n.title, content: n.content, pinned: n.pinned, createdAt: n.createdAt, updatedAt: n.updatedAt },
    })),
    ...oldestFirst(d.tasks).map((t): Item => ({
      kind: "tasks",
      id: t.id,
      body: { title: t.title, dueDate: t.dueDate, done: t.done, doneAt: t.doneAt, createdAt: t.createdAt, updatedAt: t.updatedAt },
    })),
  ];

  const batches: ImportBatch[] = [];
  let current = emptyBatch();
  let size = bytes(current.payload);
  let tooLarge = 0;
  const empty = (b: ImportBatch) => !b.ids.notes.length && !b.ids.tasks.length && !b.ids.links.length;

  for (const item of items) {
    const itemSize = bytes(item.body) + 1; // + comma
    if (bytes(emptyBatch().payload) + itemSize > maxBytes) {
      tooLarge++;
      continue;
    }
    if (size + itemSize > maxBytes || current.ids[item.kind].length >= IMPORT_MAX[item.kind]) {
      batches.push(current);
      current = emptyBatch();
      size = bytes(current.payload);
    }
    (current.payload[item.kind] as Item["body"][]).push(item.body);
    current.ids[item.kind].push(item.id);
    size += itemSize;
  }

  const colors = Object.entries(d.folderColors)
    .slice(0, IMPORT_MAX.folderColors)
    .map(([name, color]) => ({ name, color }));
  if (colors.length) {
    if (size + bytes(colors) > maxBytes) {
      batches.push(current);
      current = emptyBatch();
    }
    current.payload.folderColors = colors;
    current.colors = true;
  }
  if (!empty(current) || current.colors) batches.push(current);
  return { batches: batches.filter((b) => !empty(b) || b.colors), tooLarge };
}

/** Guest data minus what `batch` imported. */
export function withoutImported(d: GuestData, batch: ImportBatch, now: string): GuestData {
  const notes = new Set(batch.ids.notes);
  const tasks = new Set(batch.ids.tasks);
  const links = new Set(batch.ids.links);
  const remaining = d.links.filter((l) => !links.has(l.id));
  return {
    savedAt: now,
    notes: d.notes.filter((n) => !notes.has(n.id)),
    tasks: d.tasks.filter((t) => !tasks.has(t.id)),
    links: remaining,
    folderColors: batch.colors ? {} : d.folderColors,
    // The API import has no folder pins: keep pins only for folders still in this browser.
    folderPins: d.folderPins.filter((name) => remaining.some((l) => l.category === name)),
  };
}
