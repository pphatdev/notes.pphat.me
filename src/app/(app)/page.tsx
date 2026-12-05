import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "@/components/icons";
import { NoteCard } from "@/components/note-card";
import { TaskItem } from "@/components/task-item";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { addDays, dayLabel, isCalendarDate, longDay, todayIn } from "@/lib/date";
import { noteListSchema, taskListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { captureNote, createTask } from "./actions";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; focus?: string }>;
}) {
  const { date: dateParam, focus } = await searchParams;
  const timeZone = await appTimeZone();
  const today = todayIn(timeZone);
  const date = isCalendarDate(dateParam) ? dateParam : today;
  const path = date === today ? "/" : `/?date=${date}`;

  const [day, inbox, notes] = await loadWithSession(path, () =>
    Promise.all([
      api(`/tasks?date=${date}`, taskListSchema),
      api("/tasks?inbox=true&status=open", taskListSchema),
      api("/notes?limit=8", noteListSchema),
    ]),
  );
  const open = day.data.filter((t) => !t.done).length;
  const done = day.data.length - open;
  const pinned = notes.data.filter((n) => n.pinned);
  const recent = notes.data.filter((n) => !n.pinned).slice(0, 4);

  return (
    <main className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
      {/* ------------------------------------------------ tasks */}
      <section aria-labelledby="day-heading" className="min-w-0 space-y-6">
        <div className="flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <p className="type-mono mb-1 text-muted">{longDay(date)}</p>
            <h1 id="day-heading" className="type-display">
              {dayLabel(date, today)}
            </h1>
          </div>
          <div className="flex items-center gap-1">
            {date !== today ? (
              <Link href="/" prefetch={false} className="btn-secondary mr-1">
                Today
              </Link>
            ) : null}
            <Link
              id="prev-day"
              href={`/?date=${addDays(date, -1)}`}
              prefetch={false}
              className="btn-icon"
              aria-label="Previous day"
              title="Previous day  ["
            >
              <ChevronLeftIcon />
            </Link>
            <Link
              id="next-day"
              href={`/?date=${addDays(date, 1)}`}
              prefetch={false}
              className="btn-icon"
              aria-label="Next day"
              title="Next day  ]"
            >
              <ChevronRightIcon />
            </Link>
          </div>
        </div>

        <form action={createTask} className="card flex items-center gap-3 px-4 transition-[border-color,box-shadow] duration-120 ease-out focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--focus-ring)]">
          <PlusIcon className="shrink-0 text-muted" />
          <input type="hidden" name="dueDate" value={date} />
          <input
            id="quick-task"
            name="title"
            placeholder={date === today ? "Add a task for today" : `Add a task for ${dayLabel(date, today)}`}
            aria-label="New task"
            autoComplete="off"
            autoFocus={focus === "task"}
            maxLength={500}
            className="field-bare h-12"
          />
          <kbd aria-hidden="true" className="[@media(hover:none)]:hidden">T</kbd>
        </form>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border-subtle bg-surface-low px-4 py-2.5">
            <h2 className="type-label text-on-surface-variant">Tasks</h2>
            <p className="type-mono text-muted">
              {open} open · {done} done
            </p>
          </div>
          {day.data.length ? (
            <ul className="divide-y divide-border-subtle">
              {day.data.map((task) => (
                <TaskItem key={task.id} task={task} viewDate={date} today={today} />
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-muted">
              Nothing planned. Press <kbd>T</kbd> to add a task.
            </p>
          )}
        </div>

        {inbox.data.length ? (
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border-subtle bg-surface-low px-4 py-2.5">
              <h2 className="type-label text-on-surface-variant">No date</h2>
              <p className="type-mono text-muted">{inbox.data.length}</p>
            </div>
            <ul className="divide-y divide-border-subtle">
              {inbox.data.map((task) => (
                <TaskItem key={task.id} task={task} viewDate={date} today={today} />
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* ------------------------------------------------ quick notes */}
      <aside aria-label="Quick notes" className="min-w-0 space-y-8">
        <form
          action={captureNote}
          className="card transition-[border-color,box-shadow] duration-120 ease-out focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--focus-ring)]"
        >
          <label htmlFor="quick-note" className="type-label block px-4 pt-3 text-on-surface-variant">
            Quick note
          </label>
          <textarea
            id="quick-note"
            name="content"
            rows={4}
            placeholder="Capture a note…"
            autoFocus={focus === "note"}
            maxLength={50_000}
            className="field-bare block resize-none px-4 py-2"
          />
          <div className="flex items-center justify-between border-t border-border-subtle px-3 py-2.5">
            <span className="type-label inline-flex items-center gap-1.5 text-muted">
              <kbd>⌘↵</kbd> to save
            </span>
            <button type="submit" className="btn-primary">
              Save note
            </button>
          </div>
        </form>

        {pinned.length ? (
          <section aria-labelledby="pinned-heading" className="space-y-3">
            <h2 id="pinned-heading" className="type-headline">
              Pinned
            </h2>
            <ul className="space-y-2">
              {pinned.map((note) => (
                <li key={note.id}>
                  <NoteCard note={note} timeZone={timeZone} compact />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="recent-heading" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-heading" className="type-headline">
              Recent
            </h2>
            <Link href="/notes" prefetch={false} className="type-label text-primary hover:underline">
              All quick notes
            </Link>
          </div>
          {recent.length ? (
            <ul className="space-y-2">
              {recent.map((note) => (
                <li key={note.id}>
                  <NoteCard note={note} timeZone={timeZone} compact />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No quick notes yet. Capture one above.</p>
          )}
        </section>
      </aside>
    </main>
  );
}
