"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { importGuestData } from "@/app/(app)/actions";
import { useGuestActions } from "@/lib/guest/actions";
import { guestCounts, hasGuestData } from "@/lib/guest/data";
import { importBatches, withoutImported } from "@/lib/guest/import";
import {
  clearGuest,
  dismissImport,
  getGuestSnapshot,
  importDismissedFor,
  updateGuest,
  useGuestData,
} from "@/lib/guest/store";
import { NotePenIcon } from "../icons";

/** "New note" when signed out: creates the note in this browser and opens it. */
export function GuestNewNoteButton({
  className,
  ariaLabel,
  children,
}: {
  className?: string;
  ariaLabel?: string;
  children?: React.ReactNode;
}) {
  const { createNote } = useGuestActions();
  return (
    <form action={createNote}>
      <button
        type="submit"
        className={className ?? "btn-primary h-8 px-3 text-[13px]"}
        title="New note"
        aria-label={ariaLabel}
      >
        {children ?? (
          <>
            <NotePenIcon />
            <span className="hidden sm:inline">New note</span>
          </>
        )}
      </button>
    </form>
  );
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** "3 notes, 5 tasks and 1 bookmark" (only the non-zero parts). */
export function describeCounts({
  notes,
  tasks,
  links,
}: {
  notes: number;
  tasks: number;
  links: number;
}): string {
  const parts = [
    notes ? plural(notes, "note", "notes") : "",
    tasks ? plural(tasks, "task", "tasks") : "",
    links ? plural(links, "bookmark", "bookmarks") : "",
  ].filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "folder colours";
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

type Status =
  | { kind: "idle" }
  | { kind: "working"; done: number; total: number }
  | { kind: "error"; message: string }
  | {
      kind: "done";
      notes: number;
      tasks: number;
      links: number;
      skipped: number;
      tooLarge: number;
    };

/**
 * Signed in, with data saved in this browser while signed out: offer to move it into the
 * account. Each batch is removed from the browser once the API has it, so a failed or
 * interrupted import can simply be retried. "Keep in this browser" hides the offer until
 * the browser data changes.
 */
export function GuestImportBanner() {
  const data = useGuestData();
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  if (status.kind === "done") {
    return (
      <Banner>
        <p className="min-w-0 flex-1">
          Imported {describeCounts(status)} into your account.
          {status.skipped
            ? ` ${plural(status.skipped, "bookmark was", "bookmarks were")} already saved.`
            : ""}
          {status.tooLarge
            ? ` ${plural(status.tooLarge, "item is", "items are")} too large to import and stayed in this browser.`
            : ""}
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setHidden(true)}
        >
          Done
        </button>
      </Banner>
    );
  }

  if (
    !data ||
    !hasGuestData(data) ||
    (status.kind === "idle" && importDismissedFor() === data.savedAt)
  )
    return null;

  async function runImport() {
    const { batches, tooLarge } = importBatches(getGuestSnapshot());
    const totals = { notes: 0, tasks: 0, links: 0, skipped: 0 };
    setStatus({ kind: "working", done: 0, total: batches.length });
    for (const [i, batch] of batches.entries()) {
      const outcome = await importGuestData(batch.payload).catch(() => ({
        ok: false as const,
        error: "The import failed. Try again.",
      }));
      if (!outcome.ok) {
        setStatus({ kind: "error", message: outcome.error });
        router.refresh();
        return;
      }
      totals.notes += outcome.result.imported.notes;
      totals.tasks += outcome.result.imported.tasks;
      totals.links += outcome.result.imported.links;
      totals.skipped += outcome.result.skipped.links;
      updateGuest((d) => withoutImported(d, batch, new Date().toISOString()));
      setStatus({ kind: "working", done: i + 1, total: batches.length });
    }
    if (!tooLarge) clearGuest();
    setStatus({ kind: "done", ...totals, tooLarge });
    router.refresh();
  }

  const working = status.kind === "working";
  return (
    <Banner>
      <p className="min-w-0 flex-1">
        This browser has {describeCounts(guestCounts(data))} you saved while
        signed out.{" "}
        {status.kind === "error" ? (
          <span className="text-error">{status.message}</span>
        ) : (
          "Import them into your account?"
        )}
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className="btn-secondary"
          disabled={working}
          onClick={() => {
            dismissImport(data.savedAt);
            setHidden(true);
          }}
        >
          Keep in this browser
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={working}
          onClick={runImport}
        >
          {working
            ? `Importing… ${status.done}/${status.total}`
            : status.kind === "error"
              ? "Import the rest"
              : "Import"}
        </button>
      </div>
    </Banner>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="card enter mb-8 flex flex-wrap items-center gap-3 px-4 py-3 type-body-sm"
    >
      {children}
    </div>
  );
}
