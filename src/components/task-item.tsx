import type { AppActions } from "@/lib/app-actions";
import { addDays, shortDay } from "@/lib/date";
import type { Task } from "@/lib/schemas";
import { ArrowRightIcon, CheckIcon, TrashIcon } from "./icons";

/**
 * One task row. Every control is a plain form (a server action signed in, so it
 * works before hydration; a browser-only action signed out). Row actions show on hover/focus (always on touch).
 */
export function TaskItem({
  task,
  viewDate,
  today,
  actions,
}: {
  task: Task;
  viewDate: string;
  today: string;
  actions: Pick<AppActions, "setTaskDone" | "moveTask" | "deleteTask">;
}) {
  const isPlannedHere = task.dueDate === viewDate;
  const hereLabel = viewDate === today ? "Move to today" : `Move to ${shortDay(viewDate, today)}`;

  return (
    <li className="group enter flex items-center gap-3 px-4 py-1.5 transition-colors duration-120 ease-out hover:bg-surface-low">
      <form action={actions.setTaskDone.bind(null, task.id, !task.done)} className="flex">
        <button
          type="submit"
          aria-label={task.done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          className={`grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors duration-120 ease-out ${
            task.done
              ? "border-primary bg-primary text-on-primary"
              : "border-border-strong text-transparent hover:border-primary hover:text-primary"
          }`}
        >
          <CheckIcon className="size-3" />
        </button>
      </form>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <p className={`truncate ${task.done ? "text-muted line-through decoration-border-strong" : ""}`}>{task.title}</p>
        {task.overdue && task.dueDate ? (
          <span className="tag shrink-0 bg-secondary-container/25 text-secondary">From {shortDay(task.dueDate, today)}</span>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center opacity-0 transition-opacity duration-120 ease-out group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        {!task.done && !isPlannedHere ? (
          <form action={actions.moveTask.bind(null, task.id, viewDate)}>
            <button type="submit" className="btn-icon" aria-label={hereLabel} title={hereLabel}>
              <ArrowRightIcon />
            </button>
          </form>
        ) : null}
        {!task.done ? (
          <form action={actions.moveTask.bind(null, task.id, addDays(viewDate, 1))}>
            <button type="submit" className="btn-icon type-mono" aria-label="Move to the next day" title="Move to the next day">
              +1d
            </button>
          </form>
        ) : null}
        <form action={actions.deleteTask.bind(null, task.id)}>
          <button
            type="submit"
            className="btn-icon hover:text-error"
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
          >
            <TrashIcon />
          </button>
        </form>
      </div>
    </li>
  );
}
