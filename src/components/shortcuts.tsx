"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Single-key shortcuts → element to focus, or the page to open it on. */
const FOCUS_KEYS: Record<string, { id: string; fallback: string }> = {
  t: { id: "quick-task", fallback: "/?focus=task" },
  n: { id: "quick-note", fallback: "/?focus=note" },
  "/": { id: "search", fallback: "/notes?focus=search" },
};

const CLICK_KEYS: Record<string, string> = { "[": "prev-day", "]": "next-day" };

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/**
 * Global keyboard shortcuts for quick access. Single keys are ignored while
 * typing; ⌘/Ctrl combos work everywhere.
 */
export function Shortcuts() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;

      // ⌘/Ctrl+S: save the open note.
      if (mod && e.key.toLowerCase() === "s") {
        const form = document.getElementById("note-form");
        if (form instanceof HTMLFormElement) {
          e.preventDefault();
          form.requestSubmit();
        }
        return;
      }

      // ⌘/Ctrl+Enter: submit the form the cursor is in.
      if (mod && e.key === "Enter" && e.target instanceof HTMLElement) {
        const form = e.target.closest("form");
        if (form) {
          e.preventDefault();
          form.requestSubmit();
        }
        return;
      }

      if (mod || e.altKey || isTyping(e.target)) return;

      const focus = FOCUS_KEYS[e.key];
      if (focus) {
        e.preventDefault();
        const el = document.getElementById(focus.id);
        if (el instanceof HTMLElement) el.focus();
        else router.push(focus.fallback);
        return;
      }

      const clickId = CLICK_KEYS[e.key];
      if (clickId) document.getElementById(clickId)?.click();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
