import { z } from "zod";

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

export const linkSchema = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string(),
  category: z.string(),
  pinned: z.boolean(),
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
  data: z.array(z.object({ name: z.string(), count: z.number() })),
});

export const LINK_URL_MAX = 2048;
export const LINK_TITLE_MAX = 200;
export const LINK_CATEGORY_MAX = 40;
