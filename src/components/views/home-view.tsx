import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import { DEFAULT_TAGS, noteTags } from "@/lib/notes";
import type { Link as SavedLink, Note, Task } from "@/lib/schemas";
import { EmptyState } from "../empty-state";
import { ArrowRightIcon, CalendarCheckIcon, CheckIcon, LinkIcon, NotebookIcon, PlusIcon } from "../icons";
import { NoteCapture } from "../note-capture";
import { NoteCard } from "../note-card";
import { QuickLinkCard } from "../quick-link-card";
import { Searchbar } from "../searchbar";
import { SectionHeading } from "../section-heading";
import { TaskItem } from "../task-item";
import { GradientTitle } from "../gradient-title";

export const HOME_LINKS_SHOWN = 8;
export const HOME_NOTES_SHOWN = 9;
const TASKS_SHOWN = 5;

export interface HomeData {
  /** Up to HOME_LINKS_SHOWN links (in `linkCategory` when set). */
  links: SavedLink[];
  /** Links matching the current chip. */
  linksTotal: number;
  /** All links. */
  allLinksTotal: number;
  categories: string[];
  /** Today's day view. */
  tasks: Task[];
  /** Up to HOME_NOTES_SHOWN notes. */
  notes: Note[];
  notesTotal: number;
}

/** Home: spotlight search, quick links, today's tasks, quick notes. Signed in or out. */
export function HomeView({
  data,
  actions,
  guest,
  focus,
  linkCategory,
  today,
  timeZone,
}: {
  data: HomeData;
  actions: AppActions;
  guest: boolean;
  focus?: string;
  linkCategory?: string;
  today: string;
  timeZone: string;
}) {
  const chipCategories = [...data.categories];
  if (linkCategory && !chipCategories.includes(linkCategory)) chipCategories.push(linkCategory);
  chipCategories.sort((a, b) => a.localeCompare(b));

  const captureTags = [...new Set([...data.notes.flatMap((n) => noteTags(n.content)), ...DEFAULT_TAGS])].slice(0, 6);
  // Newest first on home, so a task added here is always visible; /today keeps the planner order.
  const openTasks = data.tasks.filter((t) => !t.done).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = openTasks.length;
  const hiddenTasks = open - TASKS_SHOWN;
  // `today` is a calendar date in the app time zone; format it as that date, not as an instant.
  const todayLabel = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(
    new Date(`${today}T00:00:00Z`),
  );

  return (
    <main className="space-y-14">
      {/* ------------------------------------------------ spotlight */}
      <section className="mx-auto max-w-3xl pt-2 text-center sm:pt-6">
        <p className="eyebrow mb-5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          {todayLabel}
          {open ? (
            <>
              <span aria-hidden="true" className="text-border-strong">/</span>
              {open} open {open === 1 ? "task" : "tasks"}
            </>
          ) : null}
        </p>
        <h1 className="type-display text-balance sm:text-[52px] sm:leading-[60px]">
          <GradientTitle text="Find a note, jump to a link" />
        </h1>
        <p className="mt-3 text-on-surface-variant">
          Search across your saved links and quick notes, or capture a thought below.
        </p>
        <div className="mt-7 text-left">
          <Searchbar autoFocus={focus === "search"} />
        </div>
      </section>

      {/* ------------------------------------------------ quick links */}
      <section aria-labelledby="links-heading" className="space-y-4">
        <SectionHeading
          id="links-heading"
          icon={<LinkIcon />}
          title="Quick links"
          count={data.linksTotal}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6"
        >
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
        </SectionHeading>

        {data.links.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.links.map((link) => (
              <li key={link.id}>
                <QuickLinkCard link={link} guest={guest} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<LinkIcon className="size-5" />}
            title={linkCategory ? `No links in ${linkCategory}` : "No quick links yet"}
            hint="Save the pages you open every day. They show up here as cards, one click away."
            action={
              <Link href="/links?focus=link" prefetch={false} className="btn-secondary">
                <PlusIcon />
                Add a link
              </Link>
            }
          />
        )}
        {data.linksTotal > HOME_LINKS_SHOWN || data.allLinksTotal > HOME_LINKS_SHOWN ? (
          <Link href="/links" prefetch={false} className="type-label inline-flex items-center gap-1 text-primary hover:underline">
            Manage quick links <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
      </section>

      {/* ------------------------------------------------ today */}
      <section aria-labelledby="today-heading" className="space-y-4">
        <SectionHeading id="today-heading" icon={<CalendarCheckIcon />} title="Today" count={open} countLabel="open">
          <Link href="/today" prefetch={false} className="type-label ml-auto inline-flex items-center gap-1 text-on-surface-variant hover:text-primary">
            Plan other days <ArrowRightIcon className="size-3.5" />
          </Link>
        </SectionHeading>
        <div className="card overflow-hidden">
          <form action={actions.createTask} className="flex items-center gap-3 border-b border-border-subtle px-4 focus-within:bg-surface-low">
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
                <TaskItem key={task.id} task={task} viewDate={today} today={today} actions={actions} />
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
              <span className="icon-tile mb-2 rounded-full">
                <CheckIcon />
              </span>
              <p className="font-medium">{data.tasks.length ? "All done for today" : "Nothing planned for today"}</p>
              <p className="type-body-sm text-muted">
                Type above
                <span className="[@media(hover:none)]:hidden">
                  {" "}
                  or press <kbd>T</kbd>
                </span>{" "}
                to add a task.
              </p>
            </div>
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
        <SectionHeading id="notes-heading" icon={<NotebookIcon />} title="Quick notes" count={data.notesTotal}>
          <span className="type-label ml-auto text-muted">Pinned notes stay first</span>
        </SectionHeading>

        <NoteCapture tags={captureTags} autoFocus={focus === "note"} action={actions.captureNote} />

        {data.notes.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.notes.map((note) => (
              <li key={note.id}>
                <NoteCard note={note} timeZone={timeZone} actions={actions} />
              </li>
            ))}
          </ul>
        ) : null}
        {data.notesTotal > HOME_NOTES_SHOWN ? (
          <Link href="/notes" prefetch={false} className="type-label inline-flex items-center gap-1 text-primary hover:underline">
            All {data.notesTotal} notes <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
      </section>
    </main>
  );
}
