import { getCloudflareContext } from "@opennextjs/cloudflare";
import Link from "next/link";
import { TaskItem } from "@/components/task-item";
import { api } from "@/lib/api";
import { noteDisplayTitle } from "@/lib/notes";
import { addDays, dayLabel, isCalendarDate, todayIn } from "@/lib/date";
import { noteListSchema, taskListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { captureNote, createTask } from "./actions";

const DEFAULT_TIMEZONE = "Asia/Phnom_Penh";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; focus?: string }>;
}) {
  const { date: dateParam, focus } = await searchParams;
  const { env } = await getCloudflareContext({ async: true });
  const today = todayIn(env.APP_TIMEZONE || DEFAULT_TIMEZONE);
  const date = isCalendarDate(dateParam) ? dateParam : today;
  const path = date === today ? "/" : `/?date=${date}`;

  const [day, inbox, notes] = await loadWithSession(path, () =>
    Promise.all([
      api(`/tasks?date=${date}`, taskListSchema),
      api("/tasks?inbox=true&status=open", taskListSchema),
      api("/notes?limit=6", noteListSchema),
    ]),
  );
  const open = day.data.filter((t) => !t.done).length;

  return (
    <main className="space-y-10">
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Link id="prev-day" href={`/?date=${addDays(date, -1)}`} prefetch={false} className="btn-ghost" aria-label="Previous day">
            ‹
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{dayLabel(date, today)}</h1>
          <Link id="next-day" href={`/?date=${addDays(date, 1)}`} prefetch={false} className="btn-ghost" aria-label="Next day">
            ›
          </Link>
          {date !== today ? (
            <Link href="/" prefetch={false} className="btn-ghost ml-auto">
              Back to today
            </Link>
          ) : (
            <span className="ml-auto text-sm text-muted">{open} open</span>
          )}
        </div>

        <form action={createTask} className="mb-2">
          <input type="hidden" name="dueDate" value={date} />
          <input
            id="quick-task"
            name="title"
            placeholder="Add a task and press Enter"
            autoComplete="off"
            autoFocus={focus === "task"}
            maxLength={500}
            className="field"
          />
        </form>

        {day.data.length ? (
          <ul className="divide-y divide-border">
            {day.data.map((task) => (
              <TaskItem key={task.id} task={task} viewDate={date} today={today} />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-sm text-muted">Nothing planned. Press <kbd>t</kbd> to add a task.</p>
        )}
      </section>

      {inbox.data.length ? (
        <section>
          <h2 className="mb-2 text-sm font-medium text-muted">Inbox · no date</h2>
          <ul className="divide-y divide-border">
            {inbox.data.map((task) => (
              <TaskItem key={task.id} task={task} viewDate={date} today={today} />
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="mb-2 text-sm font-medium text-muted">Quick note</h2>
        <form action={captureNote} className="space-y-2">
          <textarea
            id="quick-note"
            name="content"
            rows={3}
            placeholder="Jot something down. ⌘/Ctrl+Enter saves."
            autoFocus={focus === "note"}
            maxLength={50_000}
            className="field resize-y"
          />
          <button type="submit" className="btn-primary text-sm">
            Save note
          </button>
        </form>
      </section>

      {notes.data.length ? (
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-medium text-muted">Notes</h2>
            <Link href="/notes" prefetch={false} className="text-sm text-accent">
              All notes →
            </Link>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {notes.data.map((note) => (
              <li key={note.id}>
                <Link
                  href={`/notes/${note.id}`}
                  prefetch={false}
                  className="block rounded-lg border border-border bg-surface p-3 hover:border-accent"
                >
                  <p className="truncate font-medium">
                    {note.pinned ? <span aria-label="Pinned">📌 </span> : null}
                    {noteDisplayTitle(note)}
                  </p>
                  <p className="line-clamp-2 text-sm text-muted">{note.title ? note.content : note.content.split("\n").slice(1).join(" ")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
