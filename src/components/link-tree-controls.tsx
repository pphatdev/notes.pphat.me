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
export function LinkTreeControls({ treeId, forceOpen, showButtons = true }: { treeId: string; forceOpen: boolean; showButtons?: boolean }) {
  useEffect(() => {
    const tree = document.getElementById(treeId);
    if (!tree) return;
    const folders = () => [...tree.querySelectorAll<HTMLDetailsElement>("details[data-folder]")];

    if (!forceOpen) {
      const opened = new Set(readOpened());
      for (const d of folders()) if (opened.has(d.dataset.folder!)) d.open = true;
    }

    const save = () => {
      if (forceOpen) return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(folders().filter((d) => d.open).map((d) => d.dataset.folder!)));
    };
    tree.addEventListener("toggle", save, true);
    return () => tree.removeEventListener("toggle", save, true);
  }, [treeId, forceOpen]);

  useEffect(() => {
    const tree = document.getElementById(treeId);
    if (!tree) return;
    const openPickers = () => [...tree.querySelectorAll<HTMLDetailsElement>("details[data-picker][open]")];

    const onToggle = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLDetailsElement) || !el.matches("[data-picker]") || !el.open) return;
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
      const picker = (e.target as Element).closest<HTMLDetailsElement>("details[data-picker]");
      if (picker) setTimeout(() => (picker.open = false), 0);
    };

    tree.addEventListener("toggle", onToggle, true);
    tree.addEventListener("submit", onSubmit);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      tree.removeEventListener("toggle", onToggle, true);
      tree.removeEventListener("submit", onSubmit);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [treeId]);

  if (!showButtons) return null;

  const setAll = (open: boolean) => {
    for (const d of document.querySelectorAll<HTMLDetailsElement>(`#${treeId} details[data-folder]`)) d.open = open;
  };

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
