import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import { FOLDER_STYLES, type FolderColor, folderMeta, toFolders, UNCATEGORISED } from "@/lib/folders";
import { DEFAULT_TAGS, noteTags } from "@/lib/notes";
import type { Link as SavedLink, Note, Task } from "@/lib/schemas";
import { EmptyState } from "../empty-state";
import { AddLinkForm } from "../add-link-form";
import { BlueprintBackdrop, Corners } from "../blueprint";
import { ArrowRightIcon, CheckIcon, CloseIcon, LinkIcon, NotebookIcon, PinIcon, PlusIcon } from "../icons";
import { NoteCapture } from "../note-capture";
import { NoteCard } from "../note-card";
import { QuickLinkCard } from "../quick-link-card";
import { Searchbar } from "../searchbar";
import { SectionHeading } from "../section-heading";
import { TaskItem } from "../task-item";
import { GradientTitle } from "../gradient-title";

/** Home loads enough bookmarks to filter by folder; the API caps one page at 100. */
export const HOME_LINKS_LIMIT = 100;
/** Three rows of the 4-column grid. */
const HOME_LINKS_SHOWN = 12;
/** Bookmark grid: 1 column on phones, 2 on tablets, 4 on the 960px column. */
const GRID = "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4";
/** Folder tab: quiet text, the current one on a soft fill. */
const tab = (current: boolean) =>
  `inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-[13px] font-medium transition-colors duration-120 ease-out ${
    current ? "bg-surface-high text-on-surface" : "text-muted hover:bg-surface-container hover:text-on-surface"
  }`;
export const HOME_NOTES_SHOWN = 9;
const TASKS_SHOWN = 5;

export interface HomeData {
  /** Up to HOME_LINKS_LIMIT links, pinned first, then newest. */
  links: SavedLink[];
  /** All links. */
  allLinksTotal: number;
  /** Folder colours and pins. */
  categories: { name: string; color: FolderColor | null; pinned?: boolean }[];
  /** Today's day view. */
  tasks: Task[];
  /** Up to HOME_NOTES_SHOWN notes. */
  notes: Note[];
  notesTotal: number;
}

/** Home: spotlight search, bookmarks filtered by folder, today's tasks, quick notes. Signed in or out. */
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
  // Folder chips: pinned folders first, then A–Z. Uncategorised links show under "All" only.
  const folders = toFolders(data.links, folderMeta(data.categories)).filter((f) => f.name !== UNCATEGORISED);
  const active = folders.find((f) => f.name === linkCategory)?.name;
  // Pinned bookmarks first, then newest (the API's order).
  const shown = active ? data.links.filter((l) => l.category.trim() === active) : data.links;
  // "Add" opens the add form in place (?focus=link), keeping the folder filter. Plain links, so it works before hydration.
  const adding = focus === "link";
  const homeHref = (add: boolean) => {
    const params = new URLSearchParams();
    if (active) params.set("lc", active);
    if (add) params.set("focus", "link");
    const query = params.toString();
    return `/${query ? `?${query}` : ""}#links-heading`;
  };

  const captureTags = [...new Set([...data.notes.flatMap((n) => noteTags(n.content)), ...DEFAULT_TAGS])].slice(0, 6);
  // Newest first on home, so a task added here is always visible; /today keeps the planner order.
  const openTasks = data.tasks.filter((t) => !t.done).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = openTasks.length;
  const hiddenTasks = open - TASKS_SHOWN;
  const todayLabel = formatTodayLabel(today);

  return (
    <main className="space-y-16">
      <HomeHero todayLabel={todayLabel} openTasks={open} focus={focus} />

      {/* ------------------------------------------------ bookmarks */}
      <section aria-labelledby="links-heading" className="space-y-4">
        <SectionHeading
          id="links-heading"
          title="Bookmarks"
          count={data.allLinksTotal}
          action={
            <Link
              href={homeHref(!adding)}
              prefetch={false}
              aria-controls={adding ? "home-add-link" : undefined}
              aria-expanded={adding}
              className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border-subtle px-2 type-label text-on-surface-variant transition-colors duration-120 ease-out hover:border-border-strong hover:bg-surface-low hover:text-on-surface"
            >
              {adding ? <CloseIcon className="size-3.5" /> : <PlusIcon className="size-3.5" />}
              {adding ? "Close" : "Add"}
              <span className="sr-only">{adding ? " the bookmark form" : " a bookmark"}</span>
            </Link>
          }
        >
          {folders.length ? (
            // Plain links (?lc=), so filtering works before hydration. Pinned folders come first.
            <nav aria-label="Bookmark folders" className="flex flex-wrap gap-0.5">
              <Link href="/#links-heading" prefetch={false} aria-current={active ? undefined : "page"} className={tab(!active)}>
                All
              </Link>
              {folders.map((folder) => (
                <Link
                  key={folder.name}
                  href={`/?lc=${encodeURIComponent(folder.name)}#links-heading`}
                  prefetch={false}
                  aria-current={active === folder.name ? "page" : undefined}
                  className={tab(active === folder.name)}
                >
                  {folder.pinned ? (
                    <>
                      <PinIcon className="size-3 shrink-0 text-accent" />
                      <span className="sr-only">Pinned:</span>
                    </>
                  ) : folder.color ? (
                    <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${FOLDER_STYLES[folder.color].swatch}`} />
                  ) : null}
                  <span className="max-w-[14ch] truncate">{folder.name}</span>
                </Link>
              ))}
            </nav>
          ) : null}
        </SectionHeading>

        {adding ? (
          <div id="home-add-link">
            <AddLinkForm categories={folders.map((f) => f.name)} defaultCategory={active} autoFocus addLink={actions.addLink} />
          </div>
        ) : null}

        {shown.length ? (
          <ul className={GRID}>
            {shown.slice(0, HOME_LINKS_SHOWN).map((link) => (
              <li key={link.id}>
                <QuickLinkCard link={link} guest={guest} size="sm" />
              </li>
            ))}
          </ul>
        ) : adding ? null : (
          <EmptyState
            icon={<LinkIcon className="size-5" />}
            title="No bookmarks yet"
            hint="Save the pages you open every day. They show up here, one click away."
            action={
              <Link href={homeHref(true)} prefetch={false} className="btn-secondary">
                <PlusIcon />
                Add a bookmark
              </Link>
            }
          />
        )}
        {data.allLinksTotal ? (
          <Link
            href={active ? `/links?category=${encodeURIComponent(active)}` : "/links"}
            prefetch={false}
            className="type-label inline-flex items-center gap-1 text-primary hover:underline"
          >
            {active
              ? shown.length > HOME_LINKS_SHOWN
                ? `All ${shown.length} in ${active}`
                : `Open ${active}`
              : data.allLinksTotal > HOME_LINKS_SHOWN
                ? `All ${data.allLinksTotal} bookmarks`
                : "Manage bookmarks"}{" "}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
      </section>

      {/* ------------------------------------------------ today */}
      <section aria-labelledby="today-heading" className="space-y-4">
        <SectionHeading id="today-heading" title="Today" count={open} countLabel="open">
          <Link href="/today" prefetch={false} className="type-label inline-flex items-center gap-1 text-on-surface-variant hover:text-primary">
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
              <span className="icon-tile mb-2">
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
        <SectionHeading id="notes-heading" title="Quick notes" count={data.notesTotal}>
          <span className="type-label text-muted">Pinned notes stay first</span>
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
        {data.notesTotal ? (
          <Link href="/notes" prefetch={false} className="type-label inline-flex items-center gap-1 text-primary hover:underline">
            All {data.notesTotal} notes <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
      </section>
    </main>
  );
}

/** `today` is a calendar date in the app time zone; format it as that date, not as an instant. */
export function formatTodayLabel(today: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(new Date(`${today}T00:00:00Z`));
}

/**
 * The page's title and search. Needs no data, so signed-out pages render it on the server
 * too (what crawlers and the first paint see) while the browser data loads.
 */
export function HomeHero({ todayLabel, openTasks = 0, focus }: { todayLabel: string; openTasks?: number; focus?: string }) {
  return (
    // Blueprint hero (after registry.pphat.me): grid backdrop, `//` eyebrow, a bracketed search panel.
    <section className="relative isolate pt-4 pb-6 text-center sm:pt-8 sm:pb-10">
      <BlueprintBackdrop />
      <p className="eyebrow mb-5">
        <span className="text-primary">{"//"}</span>
        {todayLabel}
        {openTasks ? (
          <>
            <span aria-hidden="true">·</span>
            {openTasks} open {openTasks === 1 ? "task" : "tasks"}
          </>
        ) : null}
      </p>
      <h1 className="type-display text-balance sm:text-[56px] sm:leading-[60px]">
        <GradientTitle text="Search the web, or your own notes" />
      </h1>

      <Corners tone="primary" className="mx-auto mt-10 max-w-2xl bg-background/60 p-3 text-left backdrop-blur-[2px] sm:p-4">
        <div aria-hidden="true" className="mb-3 flex items-center justify-between px-1 font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
          <span className="inline-flex items-center gap-2">
            <span className="size-1.5 bg-primary" />
            Query → Google
          </span>
          <span className="[@media(hover:none)]:hidden">Index://search</span>
        </div>
        {/* The home page is the new tab: start typing straight away, unless a link asked to focus something else. */}
        <Searchbar target="google" autoFocus={!focus || focus === "search"} />
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-1 font-mono text-[11px] leading-4 tracking-wide text-muted uppercase sm:justify-between">
          <span className="inline-flex items-center gap-1.5">
            <kbd>↵</kbd> Google
          </span>
          <span className="inline-flex items-center gap-1.5">
            <NotebookIcon className="size-3.5" /> Notes: bookmarks and notes
          </span>
          <span className="inline-flex items-center gap-1.5 [@media(hover:none)]:hidden">
            <kbd>⌘K</kbd> From anywhere
          </span>
        </p>
      </Corners>
    </section>
  );
}
