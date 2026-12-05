import type { AppActions } from "@/lib/app-actions";
import { PinFilledIcon, PinIcon } from "./icons";

/**
 * Inline quick-note capture: optional title, body, #tag chips and a pin toggle.
 * Chips and pin are real checkboxes styled with :has(), so no client JS is needed;
 * React resets the form after a successful save.
 */
export function NoteCapture({
  tags,
  autoFocus,
  action,
}: {
  tags: string[];
  autoFocus?: boolean;
  action: AppActions["captureNote"];
}) {
  return (
    <form
      action={action}
      className="card transition-[border-color,box-shadow] duration-120 ease-out focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--focus-ring)]"
    >
      <div className="px-5 pt-4">
        <input
          id="quick-note-title"
          name="title"
          placeholder="Note title (optional)"
          aria-label="Note title"
          maxLength={200}
          autoComplete="off"
          className="field-bare type-title placeholder:font-semibold"
        />
        <textarea
          id="quick-note"
          name="content"
          rows={3}
          placeholder="Capture a quick note, snippet, or reminder…"
          aria-label="Note"
          maxLength={50_000}
          autoFocus={autoFocus}
          className="field-bare mt-1 block resize-none"
        />
      </div>
      <div className="mx-5 flex flex-wrap items-center gap-2 border-t border-border-subtle py-3">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Tags</legend>
          {tags.map((t) => (
            <label
              key={t}
              className="tag cursor-pointer border border-transparent bg-surface-container px-2 py-1 text-on-surface-variant transition-colors duration-120 ease-out hover:border-border-strong has-checked:bg-[color-mix(in_srgb,var(--primary-container)_14%,transparent)] has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary"
            >
              <input type="checkbox" name="tags" value={t} className="sr-only" />#{t}
            </label>
          ))}
        </fieldset>
        <div className="ml-auto flex items-center gap-2">
          <label
            className="btn-icon group/pin cursor-pointer has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary"
            title="Pin note"
          >
            <input type="checkbox" name="pinned" className="peer sr-only" aria-label="Pin note" />
            <PinIcon className="peer-checked:hidden" />
            <PinFilledIcon className="hidden peer-checked:block" />
          </label>
          <button type="submit" className="btn-primary">
            Save note
            <kbd className="h-5 border-white/25 bg-white/10 text-[10px] text-on-primary [@media(hover:none)]:hidden">⌘↵</kbd>
          </button>
        </div>
      </div>
    </form>
  );
}
