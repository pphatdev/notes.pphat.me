"use client";

import { useActionState } from "react";
import type { AddLinkState, AppActions } from "@/lib/app-actions";
import { LinkIcon } from "./icons";

/**
 * Save a link: URL (required), optional title and category. Categories already
 * in use are offered as suggestions. The form remounts (clears) after a save.
 */
export function AddLinkForm({
  categories,
  autoFocus,
  defaultCategory,
  addLink,
}: {
  categories: string[];
  autoFocus?: boolean;
  /** Prefill the category, e.g. the folder being viewed. */
  defaultCategory?: string;
  addLink: AppActions["addLink"];
}) {
  const [state, action, pending] = useActionState<AddLinkState, FormData>(addLink, { error: null, savedAt: 0 });

  return (
    <form
      key={state.savedAt}
      action={action}
      className="card transition-[border-color,box-shadow] duration-120 ease-out focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--focus-ring)]"
    >
      <div className="flex items-center gap-3 px-4">
        <LinkIcon className="shrink-0 text-muted" />
        <input
          id="quick-link"
          name="url"
          type="text"
          inputMode="url"
          placeholder="Paste a link"
          aria-label="Link address"
          autoComplete="off"
          autoFocus={autoFocus}
          required
          maxLength={2048}
          className="field-bare h-12"
        />
        <kbd aria-hidden="true" className="[@media(hover:none)]:hidden">
          L
        </kbd>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle px-3 py-2.5">
        <input
          name="title"
          placeholder="Title (optional)"
          aria-label="Title"
          maxLength={200}
          className="field h-9 min-w-40 flex-[2] py-1.5"
        />
        <input
          name="category"
          placeholder="Category"
          aria-label="Category"
          list="link-categories"
          defaultValue={defaultCategory}
          maxLength={40}
          className="field h-9 min-w-28 flex-1 py-1.5"
        />
        <datalist id="link-categories">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Adding…" : "Add bookmark"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="type-body-sm border-t border-border-subtle px-4 py-2 text-error">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
