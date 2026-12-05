import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "@/components/icons";
import { TaskItem } from "@/components/task-item";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { addDays, dayLabel, isCalendarDate, longDay, todayIn } from "@/lib/date";
import { taskListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { createTask } from "../actions";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; focus?: string }>;
}) {
  const { date: dateParam, focus } = await searchParams;
  const timeZone = await appTimeZone();
  const today = todayIn(timeZone);
  const date = isCalendarDate(dateParam) ? dateParam : today;
  const path = date === today ? "/today" : `/today?date=${date}`;

  const [day, inbox] = await loadWithSession(path, () =>
    Promise.all([api(`/tasks?date=${date}`, taskListSchema), api("/tasks?inbox=true&status=open", taskListSchema)]),
  );
  const open = day.data.filter((t) => !t.done).length;
  const done = day.data.length - open;

  return (
    <main className="mx-auto max-w-3xl">
      {/* ------------------------------------------------ tasks */}
      <section aria-labelledby="day-heading" className="space-y-6">
        <div className="flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <p className="type-mono mb-1 text-muted">{longDay(date)}</p>
            <h1 id="day-heading" className="type-display">
              {dayLabel(date, today)}
            </h1>
          </div>
          <div className="flex items-center gap-1">
            {date !== today ? (
              <Link href="/today" prefetch={false} className="btn-secondary mr-1">
                Today
              </Link>
            ) : null}
            <Link
              id="prev-day"
              href={`/today?date=${addDays(date, -1)}`}
              prefetch={false}
              className="btn-icon"
              aria-label="Previous day"
              title="Previous day  ["
            >
              <ChevronLeftIcon />
            </Link>
            <Link
              id="next-day"
              href={`/today?date=${addDays(date, 1)}`}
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

    </main>
  );
}
