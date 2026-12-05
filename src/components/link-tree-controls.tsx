"use client";

import { useEffect } from "react";

const STORAGE_KEY = "notes.links.open";

/**
 * Expand/collapse-all buttons for the links folder tree. Folders start collapsed; the
 * ones the user opens are remembered per browser. Without JS they still toggle natively.
 * `forceOpen` (a filter or ?category= deep link decides what's open) skips saved state.
 *
 * Also makes the folder colour pickers (`details[data-picker]`) behave like popovers:
 * one open at a time, closed by an outside click, Escape, or choosing a colour.
 */
export function LinkTreeControls({
  treeId,
  forceOpen,
  showButtons = true,
  variant = "buttons",
}: {
  treeId: string;
  forceOpen: boolean;
  showButtons?: boolean;
  /** `text`: quiet "Open all · Close all" links for the editorial home chapter. */
  variant?: "buttons" | "text";
}) {
  // Listeners sit on the document and look the tree up on each event: the tree only exists
  // once there's a link, and it can appear later without this component remounting.
  useEffect(() => {
    const tree = () => document.getElementById(treeId);
    const folders = () => [...(tree()?.querySelectorAll<HTMLDetailsElement>("details[data-folder]") ?? [])];

    if (!forceOpen) {
      const opened = new Set(readOpened());
      for (const d of folders()) if (opened.has(d.dataset.folder!)) d.open = true;
    }

    // `toggle` doesn't bubble, so listen in the capture phase.
    const save = (e: Event) => {
      if (forceOpen || !(e.target instanceof HTMLDetailsElement) || !e.target.matches(`#${treeId} details[data-folder]`)) return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(folders().filter((d) => d.open).map((d) => d.dataset.folder!)));
    };
    document.addEventListener("toggle", save, true);
    return () => document.removeEventListener("toggle", save, true);
  }, [treeId, forceOpen]);

  useEffect(() => {
    const pickerSelector = `#${treeId} details[data-picker]`;
    const openPickers = () => [...document.querySelectorAll<HTMLDetailsElement>(`${pickerSelector}[open]`)];

    const onToggle = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLDetailsElement) || !el.matches(pickerSelector) || !el.open) return;
      for (const d of openPickers()) if (d !== el) d.open = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      for (const d of openPickers()) if (!d.contains(e.target as Node)) d.open = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      for (const d of openPickers()) {
        d.open = false;
        d.querySelector("summary")?.focus();
      }
    };
    // Close after the form's data is read (React reads it in its own submit listener).
    const onSubmit = (e: SubmitEvent) => {
      const picker = e.target instanceof Element ? e.target.closest<HTMLDetailsElement>(pickerSelector) : null;
      if (picker) setTimeout(() => (picker.open = false), 0);
    };

    document.addEventListener("toggle", onToggle, true);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [treeId]);

  if (!showButtons) return null;

  const setAll = (open: boolean) => {
    for (const d of document.querySelectorAll<HTMLDetailsElement>(`#${treeId} details[data-folder]`)) d.open = open;
  };

  if (variant === "text") {
    const TEXT = "text-[13px] font-medium text-muted transition-colors duration-120 ease-out hover:text-primary";
    return (
      <div className="flex items-center gap-2">
        <button type="button" className={TEXT} onClick={() => setAll(true)}>
          Open all
        </button>
        <span aria-hidden="true" className="text-border-strong">
          ·
        </span>
        <button type="button" className={TEXT} onClick={() => setAll(false)}>
          Close all
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <button type="button" className="btn-secondary h-8 px-3" onClick={() => setAll(true)}>
        Expand all
      </button>
      <button type="button" className="btn-secondary h-8 px-3" onClick={() => setAll(false)}>
        Collapse all
      </button>
    </div>
  );
}

function readOpened(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}
