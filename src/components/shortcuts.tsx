"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Single-key shortcuts → element to focus, or the page to open it on. */
const FOCUS_KEYS: Record<string, { id: string; fallback: string }> = {
  t: { id: "quick-task", fallback: "/?focus=task" },
  n: { id: "quick-note", fallback: "/?focus=note" },
  l: { id: "quick-link", fallback: "/links?focus=link" },
  "/": { id: "search", fallback: "/?focus=search" },
};

const CLICK_KEYS: Record<string, string> = { "[": "prev-day", "]": "next-day" };

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function focusById(id: string): boolean {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLElement)) return false;
  el.focus();
  if (el instanceof HTMLInputElement) el.select();
  return true;
}

/**
 * Global keyboard shortcuts. Single keys are ignored while typing;
 * ⌘/Ctrl combos work everywhere.
 */
export function Shortcuts() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      // ⌘/Ctrl+K: search.
      if (mod && key === "k") {
        e.preventDefault();
        if (!focusById("search")) router.push("/?focus=search");
        return;
      }

      // ⌘/Ctrl+S: save the open note.
      if (mod && key === "s") {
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

      // H: back to the home index (already there: back to the top).
      if (key === "h") {
        e.preventDefault();
        if (window.location.pathname === "/" && !window.location.search) window.scrollTo({ top: 0, behavior: "smooth" });
        else router.push("/");
        return;
      }

      const focus = FOCUS_KEYS[key];
      if (focus) {
        e.preventDefault();
        if (!focusById(focus.id)) router.push(focus.fallback);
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
