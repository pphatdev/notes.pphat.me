import { deleteTask, moveTask, setTaskDone } from "@/app/(app)/actions";
import { addDays, dayLabel } from "@/lib/date";
import type { Task } from "@/lib/schemas";

/**
 * One task row. Every control is a plain form posting to a server action, so
 * it works before hydration and stays accessible.
 */
export function TaskItem({ task, viewDate, today }: { task: Task; viewDate: string; today: string }) {
  const isPlannedHere = task.dueDate === viewDate;

  return (
    <li className="group flex items-start gap-3 py-2">
      <form action={setTaskDone.bind(null, task.id, !task.done)}>
        <button
          type="submit"
          aria-label={task.done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          className={`mt-0.5 size-5 shrink-0 rounded-full border-2 transition-colors ${
            task.done ? "border-accent bg-accent" : "border-border hover:border-accent"
          }`}
        />
      </form>

      <div className="min-w-0 flex-1">
        <p className={task.done ? "text-muted line-through" : ""}>{task.title}</p>
        {task.overdue && task.dueDate ? (
          <p className="text-xs text-warn">from {dayLabel(task.dueDate, today)}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 gap-1 opacity-60 group-hover:opacity-100 focus-within:opacity-100">
        {!task.done && !isPlannedHere ? (
          <form action={moveTask.bind(null, task.id, viewDate)}>
            <button type="submit" className="btn-ghost">
              {viewDate === today ? "Today" : "Here"}
            </button>
          </form>
        ) : null}
        {!task.done ? (
          <form action={moveTask.bind(null, task.id, addDays(viewDate, 1))}>
            <button type="submit" className="btn-ghost" title="Move to the next day">
              +1d
            </button>
          </form>
        ) : null}
        <form action={deleteTask.bind(null, task.id)}>
          <button type="submit" className="btn-ghost hover:text-danger" aria-label={`Delete "${task.title}"`}>
            ✕
          </button>
        </form>
      </div>
    </li>
  );
}
