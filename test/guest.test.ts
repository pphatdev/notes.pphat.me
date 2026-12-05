import { describe, expect, it } from "vitest";
import {
  EMPTY_GUEST_DATA,
  type GuestData,
  addLink,
  addNote,
  addTask,
  dayTasks,
  hasGuestData,
  inboxTasks,
  linkCategories,
  listLinks,
  listNotes,
  parseGuestData,
  patchNote,
  patchTask,
  removeLink,
  setFolderColor,
  setFolderPinned,
} from "@/lib/guest/data";
import { IMPORT_MAX, importBatches, importPayloadSchema, withoutImported } from "@/lib/guest/import";
import { parseCapture, parseFolderColor, parseNewLink, parseNewTask, parseNoteSave } from "@/lib/inputs";

const T0 = "2026-12-01T00:00:00.000Z";
const at = (minutes: number) => new Date(Date.parse(T0) + minutes * 60_000).toISOString();
const form = (entries: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const value of [v].flat()) f.append(k, value);
  return f;
};

/** Apply changes in order, ids n1, n2… */
function build(...steps: ((d: GuestData, i: number) => GuestData | null)[]): GuestData {
  return steps.reduce<GuestData>((d, step, i) => step(d, i) ?? d, EMPTY_GUEST_DATA);
}

describe("parseGuestData", () => {
  it.each([null, "", "not json", "[]", "42", '"text"'])("is empty for %j", (raw) => {
    expect(parseGuestData(raw)).toEqual(EMPTY_GUEST_DATA);
  });

  it("round-trips saved data", () => {
    const d = build(
      (d) => addNote(d, { title: "A", content: "body", pinned: true }, at(1), "n1"),
      (d) => addTask(d, { title: "Task", dueDate: "2026-12-05" }, at(2), "t1"),
      (d) => addLink(d, { url: "https://hono.dev/", title: "Hono", category: "Dev" }, at(3), "l1"),
      (d) => setFolderColor(d, "Dev", "violet", at(4)),
      (d) => setFolderPinned(d, "Dev", true, at(5)),
    );
    expect(parseGuestData(JSON.stringify(d))).toEqual(d);
  });

  it("drops only the invalid entries", () => {
    const raw = JSON.stringify({
      savedAt: T0,
      notes: [
        { id: "ok", title: "Fine", content: "", pinned: false, createdAt: T0, updatedAt: T0 },
        { id: "long", title: "x".repeat(201), content: "", pinned: false, createdAt: T0, updatedAt: T0 },
        { id: "bad-date", title: "x", content: "", pinned: false, createdAt: "yesterday", updatedAt: T0 },
      ],
      tasks: [
        { id: "t", title: "Ok", dueDate: "2026-12-05", done: false, doneAt: null, createdAt: T0, updatedAt: T0 },
        { id: "t2", title: "Bad day", dueDate: "2026-02-30", done: false, doneAt: null, createdAt: T0, updatedAt: T0 },
      ],
      links: [
        { id: "l", url: "https://hono.dev/", title: "", category: "", pinned: false, createdAt: T0, updatedAt: T0 },
        { id: "xss", url: "javascript:alert(1)", title: "", category: "", pinned: false, createdAt: T0, updatedAt: T0 },
      ],
      folderColors: { Dev: "violet", Evil: "#f00", "": "red" },
      folderPins: ["Dev", "Dev", "", 42, "x".repeat(41)],
    });
    const d = parseGuestData(raw);
    expect(d.notes.map((n) => n.id)).toEqual(["ok"]);
    expect(d.tasks.map((t) => t.id)).toEqual(["t"]);
    expect(d.links.map((l) => l.id)).toEqual(["l"]);
    expect(d.links[0]!.icon).toEqual({ kind: "auto" });
    expect(d.folderColors).toEqual({ Dev: "violet" });
    expect(d.folderPins).toEqual(["Dev"]);
  });

  it("reads data saved before folder pins existed", () => {
    expect(parseGuestData(JSON.stringify({ savedAt: T0, notes: [], tasks: [], links: [], folderColors: {} })).folderPins).toEqual([]);
  });
});

describe("guest notes", () => {
  const d = build(
    (d) => addNote(d, { title: "Old", content: "alpha #idea", pinned: false }, at(1), "n1"),
    (d) => addNote(d, { title: "Pinned", content: "beta", pinned: true }, at(2), "n2"),
    (d) => addNote(d, { title: "New", content: "Gamma", pinned: false }, at(3), "n3"),
  );

  it("lists pinned first, then most recently edited, like the API", () => {
    expect(listNotes(d, {}).data.map((n) => n.id)).toEqual(["n2", "n3", "n1"]);
    const edited = patchNote(d, "n1", { content: "alpha edited" }, at(9));
    expect(listNotes(edited, {}).data.map((n) => n.id)).toEqual(["n2", "n1", "n3"]);
  });

  it("searches title and content case-insensitively, and filters pinned", () => {
    expect(listNotes(d, { search: "GAMMA" }).data.map((n) => n.id)).toEqual(["n3"]);
    expect(listNotes(d, { search: "#idea" }).data.map((n) => n.id)).toEqual(["n1"]);
    expect(listNotes(d, { pinned: true }).data.map((n) => n.id)).toEqual(["n2"]);
  });

  it("pages", () => {
    const page = listNotes(d, { page: 2, limit: 2 });
    expect(page.data.map((n) => n.id)).toEqual(["n1"]);
    expect(page.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it("stamps savedAt on every change", () => {
    expect(d.savedAt).toBe(at(3));
    expect(hasGuestData(d)).toBe(true);
    expect(hasGuestData(EMPTY_GUEST_DATA)).toBe(false);
  });
});

describe("guest tasks", () => {
  const d = build(
    (d) => addTask(d, { title: "Yesterday, open", dueDate: "2026-12-04" }, at(1), "t1"),
    (d) => addTask(d, { title: "Today", dueDate: "2026-12-05" }, at(2), "t2"),
    (d) => addTask(d, { title: "Tomorrow", dueDate: "2026-12-06" }, at(3), "t3"),
    (d) => addTask(d, { title: "Inbox", dueDate: null }, at(4), "t4"),
    (d) => addTask(d, { title: "Yesterday, done", dueDate: "2026-12-04" }, at(5), "t5"),
    (d) => patchTask(d, "t5", { done: true }, at(6)),
  );

  it("day view: the day's tasks plus open ones carried over, open first", () => {
    const day = dayTasks(d, "2026-12-05");
    expect(day.map((t) => [t.id, t.overdue])).toEqual([
      ["t1", true],
      ["t2", false],
    ]);
    expect(dayTasks(d, "2026-12-04").map((t) => t.id)).toEqual(["t1", "t5"]);
  });

  it("inbox: open tasks without a date", () => {
    expect(inboxTasks(d).map((t) => t.id)).toEqual(["t4"]);
  });

  it("keeps the first completion time, and clears it when reopened", () => {
    const again = patchTask(d, "t5", { done: true }, at(30));
    expect(again.tasks.find((t) => t.id === "t5")!.doneAt).toBe(at(6));
    expect(patchTask(d, "t5", { done: false }, at(30)).tasks.find((t) => t.id === "t5")!.doneAt).toBeNull();
  });

  it("moves a task to another day", () => {
    const moved = patchTask(d, "t3", { dueDate: "2026-12-05" }, at(7));
    expect(dayTasks(moved, "2026-12-05").map((t) => t.id)).toContain("t3");
  });
});

describe("guest links", () => {
  const d = build(
    (d) => addLink(d, { url: "https://b.test/", title: "Bee", category: "dev" }, at(1), "l1"),
    (d) => addLink(d, { url: "https://a.test/", title: "Ay", category: "Design" }, at(2), "l2"),
    (d) => addLink(d, { url: "https://c.test/", title: "", category: "" }, at(3), "l3"),
  );

  it("refuses a URL that's already saved", () => {
    expect(addLink(d, { url: "https://a.test/", title: "", category: "" }, at(9), "dup")).toBeNull();
  });

  it("lists pinned first, then newest added; filters by category and search", () => {
    expect(listLinks(d, {}).data.map((l) => l.id)).toEqual(["l3", "l2", "l1"]);
    expect(listLinks(d, { category: "dev" }).data.map((l) => l.id)).toEqual(["l1"]);
    expect(listLinks(d, { search: "A.TEST" }).data.map((l) => l.id)).toEqual(["l2"]);
    expect(listLinks(d, { search: "design" }).data.map((l) => l.id)).toEqual(["l2"]);
  });

  it("lists categories A–Z ignoring case, with colours", () => {
    const coloured = setFolderColor(d, "dev", "green", at(4));
    expect(linkCategories(coloured)).toEqual([
      { name: "Design", count: 1, color: null, pinned: false },
      { name: "dev", count: 1, color: "green", pinned: false },
    ]);
    expect(linkCategories(setFolderColor(coloured, "dev", null, at(5)))[1]!.color).toBeNull();
  });

  it("pins and unpins folders, only ones with links", () => {
    const pinned = setFolderPinned(setFolderPinned(d, "dev", true, at(4)), "dev", true, at(5));
    expect(pinned.folderPins).toEqual(["dev"]);
    expect(linkCategories(pinned).find((c) => c.name === "dev")!.pinned).toBe(true);
    expect(setFolderPinned(pinned, "dev", false, at(6)).folderPins).toEqual([]);
    expect(setFolderPinned(d, "Nope", true, at(4))).toBe(d);
  });

  it("ignores a colour for a folder with no links", () => {
    expect(setFolderColor(d, "Nope", "red", at(4))).toBe(d);
    expect(linkCategories(setFolderColor(removeLink(d, "l1", at(4)), "dev", "red", at(5))).map((c) => c.name)).toEqual(["Design"]);
  });
});

describe("import batches", () => {
  const d = build(
    (d) => addLink(d, { url: "https://old.test/", title: "", category: "Dev" }, at(1), "l-old"),
    (d) => addLink(d, { url: "https://new.test/", title: "", category: "Dev" }, at(2), "l-new"),
    (d) => addNote(d, { title: "Note", content: "body", pinned: false }, at(3), "n1"),
    (d) => addTask(d, { title: "Task", dueDate: null }, at(4), "t1"),
    (d) => setFolderColor(d, "Dev", "violet", at(5)),
  );

  it("puts everything in one batch when it fits, links oldest first, colours included", () => {
    const { batches, tooLarge } = importBatches(d);
    expect(tooLarge).toBe(0);
    expect(batches).toHaveLength(1);
    const [batch] = batches;
    expect(batch!.payload.links.map((l) => l.url)).toEqual(["https://old.test/", "https://new.test/"]);
    expect(batch!.payload.folderColors).toEqual([{ name: "Dev", color: "violet" }]);
    expect(batch!.ids).toEqual({ notes: ["n1"], tasks: ["t1"], links: ["l-old", "l-new"] });
    expect(importPayloadSchema.safeParse(batch!.payload).success).toBe(true);
  });

  it("splits by size and leaves out an item too large for any batch", () => {
    const big = build(
      (d) => addNote(d, { title: "a", content: "x".repeat(400), pinned: false }, at(1), "a"),
      (d) => addNote(d, { title: "b", content: "x".repeat(400), pinned: false }, at(2), "b"),
      (d) => addNote(d, { title: "huge", content: "x".repeat(5_000), pinned: false }, at(3), "huge"),
    );
    const { batches, tooLarge } = importBatches(big, 1_000);
    expect(tooLarge).toBe(1);
    expect(batches.map((b) => b.ids.notes)).toEqual([["a"], ["b"]]);
    for (const b of batches) expect(new TextEncoder().encode(JSON.stringify(b.payload)).length).toBeLessThanOrEqual(1_000);
  });

  it("counts multi-byte text in bytes, not characters", () => {
    const khmer = build((d) => addNote(d, { title: "ក", content: "សួស្តី".repeat(100), pinned: false }, at(1), "k"));
    const bytes = new TextEncoder().encode(JSON.stringify(importBatches(khmer).batches[0]!.payload)).length;
    expect(importBatches(khmer, bytes - 1).tooLarge).toBe(1);
  });

  it("respects the per-request item caps", () => {
    let many = EMPTY_GUEST_DATA;
    for (let i = 0; i < IMPORT_MAX.notes + 1; i++) many = addNote(many, { title: `n${i}`, content: "", pinned: false }, at(i), `n${i}`);
    expect(importBatches(many).batches.map((b) => b.ids.notes.length)).toEqual([IMPORT_MAX.notes, 1]);
  });

  it("removes what a batch imported, colours only with the batch that carried them", () => {
    const [batch] = importBatches(d).batches;
    const rest = withoutImported(d, batch!, at(10));
    expect(hasGuestData(rest)).toBe(false);
    expect(withoutImported(d, { ...batch!, colors: false }, at(10)).folderColors).toEqual({ Dev: "violet" });
    // Folder pins aren't imported; they go once their folder has no links left here.
    const pinned = setFolderPinned(d, "Dev", true, at(6));
    expect(withoutImported(pinned, batch!, at(10)).folderPins).toEqual([]);
    expect(withoutImported(pinned, { ...batch!, ids: { ...batch!.ids, links: [] } }, at(10)).folderPins).toEqual(["Dev"]);
  });

  it("has nothing to send for empty data", () => {
    expect(importBatches(EMPTY_GUEST_DATA)).toEqual({ batches: [], tooLarge: 0 });
  });
});

describe("shared form parsing", () => {
  it("quick-add task: trims, keeps the day, ignores empty", () => {
    expect(parseNewTask(form({ title: "  Ship it ", dueDate: "2026-12-05" }))).toEqual({ title: "Ship it", dueDate: "2026-12-05" });
    expect(parseNewTask(form({ title: "Someday", dueDate: "" }))).toEqual({ title: "Someday", dueDate: null });
    expect(parseNewTask(form({ title: "  " }))).toBeNull();
    expect(parseNewTask(form({ title: "x", dueDate: "2026-02-30" }))).toBeNull();
  });

  it("capture: appends chosen tags, reads the pin, ignores empty", () => {
    expect(parseCapture(form({ title: "", content: "Idea", tags: ["dev", "idea"], pinned: "on" }))).toEqual({
      title: "",
      content: "Idea\n\n#dev #idea",
      pinned: true,
    });
    expect(parseCapture(form({ title: " ", content: "  " }))).toBeNull();
  });

  it("note editor: rejects over-long fields", () => {
    expect(parseNoteSave(form({ title: "T", content: "C" }))).toEqual({ title: "T", content: "C" });
    expect(parseNoteSave(form({ title: "x".repeat(201), content: "" }))).toBeNull();
  });

  it("add link: normalises the URL or explains the problem", () => {
    expect(parseNewLink(form({ url: "hono.dev/docs", title: " Hono ", category: "Dev" }))).toEqual({
      url: "https://hono.dev/docs",
      title: "Hono",
      category: "Dev",
    });
    expect(parseNewLink(form({ url: "javascript:alert(1)" }))).toEqual({ error: "Enter a web address, like hono.dev/docs." });
  });

  it("folder colour: unknown values reset to the default", () => {
    expect(parseFolderColor(" Dev ", form({ color: "violet" }))).toEqual({ name: "Dev", color: "violet" });
    expect(parseFolderColor("Dev", form({ color: "#ff0000" }))).toEqual({ name: "Dev", color: null });
    expect(() => parseFolderColor("  ", form({ color: "red" }))).toThrow();
  });
});
