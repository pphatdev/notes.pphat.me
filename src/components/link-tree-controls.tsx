"use client";

import { useEffect } from "react";

const STORAGE_KEY = "notes.links.open";

/**
 * Expand/collapse-all buttons for the links folder tree. Folders start collapsed; the
 * ones the user opens are remembered per browser. Without JS they still toggle natively.
 * `forceOpen` (a filter or ?category= deep link decides what's open) skips saved state.
 */
export function LinkTreeControls({ treeId, forceOpen }: { treeId: string; forceOpen: boolean }) {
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
