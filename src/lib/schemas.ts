import { z } from "zod";
import { FOLDER_COLORS } from "./folders";

/** Response contracts for api.pphat.me /v1/api/notes and /v1/api/tasks. */

export const noteSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  pinned: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Note = z.infer<typeof noteSchema>;

export const noteListSchema = z.object({
  data: z.array(noteSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  dueDate: z.string().nullable(),
  done: z.boolean(),
  doneAt: z.string().nullable(),
  overdue: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Task = z.infer<typeof taskSchema>;

export const taskListSchema = z.object({ data: z.array(taskSchema) });

export const tokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

/** Form input limits mirror the API's validation. */
export const NOTE_TITLE_MAX = 200;
export const NOTE_CONTENT_MAX = 50_000;
export const TASK_TITLE_MAX = 500;

/** Which icon a link shows: the site's own (auto), a tech-stack logo, or an upload. */
export const linkIconSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("auto") }),
  z.object({ kind: z.literal("tech"), techId: z.number(), name: z.string(), logoUrl: z.string() }),
  z.object({ kind: z.literal("upload"), url: z.string() }),
]);
export type LinkIcon = z.infer<typeof linkIconSchema>;

export const linkSchema = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string(),
  category: z.string(),
  pinned: z.boolean(),
  // Older API builds don't send it yet.
  icon: linkIconSchema.default({ kind: "auto" }),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Link = z.infer<typeof linkSchema>;

export const linkListSchema = z.object({
  data: z.array(linkSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});

export const linkCategoriesSchema = z.object({
  data: z.array(
    z.object({
      name: z.string(),
      count: z.number(),
      // Unknown or missing (older API) → default colour.
      color: z.enum(FOLDER_COLORS).nullable().catch(null).default(null),
      // Missing (older API) → not pinned.
      pinned: z.boolean().catch(false).default(false),
    }),
  ),
});

export const LINK_URL_MAX = 2048;
export const LINK_TITLE_MAX = 200;
export const LINK_CATEGORY_MAX = 40;
/** Same cap as the API (raw bytes). */
export const LINK_ICON_MAX_BYTES = 64 * 1024;

export const techStackListSchema = z.object({
  data: z.array(z.object({ id: z.number(), name: z.string(), logoUrl: z.string(), status: z.number() })),
});
export type TechStack = z.infer<typeof techStackListSchema>["data"][number];

// ---------------------------------------------------------------- custom domain

/** GET /notes-domain: the user's own domain (null on notes.pphat.me only). */
export const notesDomainSchema = z.object({
  hostname: z.string(),
  url: z.string(),
  state: z.enum(["pending", "active", "failed"]).catch("pending"),
  hostnameStatus: z.string(),
  sslStatus: z.string(),
  records: z.array(z.object({ type: z.string(), name: z.string(), value: z.string(), required: z.boolean() })),
  errors: z.array(z.string()),
  createdAt: z.string(),
  checkedAt: z.string().nullable(),
});
export type NotesDomain = z.infer<typeof notesDomainSchema>;
export const notesDomainOrNullSchema = notesDomainSchema.nullable();
