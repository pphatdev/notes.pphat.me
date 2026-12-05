import Link from "next/link";
import { ArrowRightIcon, LinkIcon, PlusIcon } from "@/components/icons";
import { NoteCapture } from "@/components/note-capture";
import { NoteCard } from "@/components/note-card";
import { QuickLinkCard } from "@/components/quick-link-card";
import { Searchbar } from "@/components/searchbar";
import { TaskItem } from "@/components/task-item";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { todayIn } from "@/lib/date";
import { DEFAULT_TAGS, noteTags } from "@/lib/notes";
import { linkCategoriesSchema, linkListSchema, noteListSchema, taskListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { createTask } from "./actions";

const LINKS_SHOWN = 8;
const NOTES_SHOWN = 9;
const TASKS_SHOWN = 5;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string; lc?: string }>;
}) {
  const { focus, lc } = await searchParams;
  const timeZone = await appTimeZone();
  const today = todayIn(timeZone);
  const linkCategory = lc?.trim().slice(0, 40) || undefined;

  const linkQuery = new URLSearchParams({ limit: String(LINKS_SHOWN) });
  if (linkCategory) linkQuery.set("category", linkCategory);

  const [links, categories, notes, tasks] = await loadWithSession(linkCategory ? `/?lc=${encodeURIComponent(linkCategory)}` : "/", () =>
    Promise.all([
      api(`/links?${linkQuery}`, linkListSchema),
      api("/links/categories", linkCategoriesSchema),
      api(`/notes?limit=${NOTES_SHOWN}`, noteListSchema),
      api(`/tasks?date=${today}`, taskListSchema),
    ]),
  );

  const chipCategories = categories.data.map((c) => c.name);
  if (linkCategory && !chipCategories.includes(linkCategory)) chipCategories.push(linkCategory);
  chipCategories.sort((a, b) => a.localeCompare(b));
  const linkTotal = categories.data.reduce((n, c) => n + c.count, 0);

  const captureTags = [...new Set([...notes.data.flatMap((n) => noteTags(n.content)), ...DEFAULT_TAGS])].slice(0, 6);
  // Newest first on home, so a task added here is always visible; /today keeps the planner order.
  const openTasks = tasks.data.filter((t) => !t.done).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = openTasks.length;
  const hiddenTasks = open - TASKS_SHOWN;

  return (
    <main className="space-y-14">
      {/* ------------------------------------------------ spotlight */}
      <section className="mx-auto max-w-3xl pt-2 text-center sm:pt-6">
        <h1 className="type-display sm:text-[48px] sm:leading-[52px]">Find a note, jump to a link</h1>
        <p className="mt-3 text-on-surface-variant">
          Search across your saved links and quick notes, or capture a thought below.
        </p>
        <div className="mt-7 text-left">
          <Searchbar autoFocus={focus === "search"} />
        </div>
      </section>

      {/* ------------------------------------------------ quick links */}
      <section aria-labelledby="links-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <h2 id="links-heading" className="shrink-0 text-[22px] leading-7 font-semibold tracking-[-0.2px]">
            Quick links <span className="type-mono align-middle font-medium text-muted">{links.pagination.total}</span>
          </h2>
          {chipCategories.length ? (
            // One scrolling row; ml-auto right-aligns it until it overflows, then it starts at the left edge.
            <nav aria-label="Link categories" className="scroll-rail -mx-4 min-w-0 px-4 py-1 sm:mx-0 sm:flex-1 sm:px-1">
              <ul className="ml-auto flex w-max gap-2">
                <li>
                  <Link href="/" prefetch={false} scroll={false} className="chip h-8 px-3.5" aria-current={!linkCategory ? "page" : undefined}>
                    All
                  </Link>
                </li>
                {chipCategories.map((c) => (
                  <li key={c}>
                    <Link
                      href={`/?lc=${encodeURIComponent(c)}`}
                      prefetch={false}
                      scroll={false}
                      className="chip h-8 px-3.5 whitespace-nowrap"
                      aria-current={linkCategory === c ? "page" : undefined}
                    >
                      {c}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>

        {links.data.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {links.data.map((link) => (
              <li key={link.id}>
                <QuickLinkCard link={link} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-muted">
            <span>{linkCategory ? `No links in ${linkCategory}.` : "No quick links yet. Save the pages you open every day."}</span>
            <Link href="/links?focus=link" prefetch={false} className="btn-secondary">
              <LinkIcon />
              Add link
            </Link>
          </div>
        )}
        {links.pagination.total > LINKS_SHOWN || linkTotal > LINKS_SHOWN ? (
          <Link href="/links" prefetch={false} className="type-label inline-flex items-center gap-1 text-primary hover:underline">
            Manage quick links <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
      </section>

      {/* ------------------------------------------------ today */}
      <section aria-labelledby="today-heading" className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 id="today-heading" className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">
            Today <span className="type-mono align-middle font-medium text-muted">{open} open</span>
          </h2>
          <Link href="/today" prefetch={false} className="type-label ml-auto inline-flex items-center gap-1 text-on-surface-variant hover:text-primary">
            Plan other days <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>
        <div className="card overflow-hidden">
          <form action={createTask} className="flex items-center gap-3 border-b border-border-subtle px-4 focus-within:bg-surface-low">
            <PlusIcon className="shrink-0 text-muted" />
            <input type="hidden" name="dueDate" value={today} />
            <input
              id="quick-task"
              name="title"
              placeholder="Add a task for today"
              aria-label="New task"
              autoComplete="off"
              autoFocus={focus === "task"}
              maxLength={500}
              className="field-bare h-12"
            />
            <kbd aria-hidden="true" className="[@media(hover:none)]:hidden">
              T
            </kbd>
          </form>
          {open ? (
            <ul className="divide-y divide-border-subtle">
              {openTasks.slice(0, TASKS_SHOWN).map((task) => (
                <TaskItem key={task.id} task={task} viewDate={today} today={today} />
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-muted">{tasks.data.length ? "All done for today." : "Nothing planned for today."}</p>
          )}
          {hiddenTasks > 0 ? (
            <Link
              href="/today"
              prefetch={false}
              className="type-label flex items-center justify-center gap-1 border-t border-border-subtle bg-surface-low px-4 py-2.5 text-on-surface-variant hover:text-primary"
            >
              {hiddenTasks} more open <ArrowRightIcon className="size-3.5" />
            </Link>
          ) : null}
        </div>
      </section>

      {/* ------------------------------------------------ quick notes */}
      <section aria-labelledby="notes-heading" className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 id="notes-heading" className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">
            Quick notes <span className="type-mono align-middle font-medium text-muted">{notes.pagination.total}</span>
          </h2>
          <span className="type-label ml-auto text-on-surface-variant">Pinned notes stay first</span>
        </div>

        <NoteCapture tags={captureTags} autoFocus={focus === "note"} />

        {notes.data.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notes.data.map((note) => (
              <li key={note.id}>
                <NoteCard note={note} timeZone={timeZone} />
              </li>
            ))}
          </ul>
        ) : null}
        {notes.pagination.total > NOTES_SHOWN ? (
          <Link href="/notes" prefetch={false} className="type-label inline-flex items-center gap-1 text-primary hover:underline">
            All {notes.pagination.total} notes <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
      </section>
    </main>
  );
}
