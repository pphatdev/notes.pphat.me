import { useSyncExternalStore } from "react";
import { EMPTY_GUEST_DATA, GUEST_STORAGE_KEY, type GuestData, parseGuestData } from "./data";

/**
 * localStorage persistence for signed-out data (browser only). Components read it with
 * useGuestData(), which is null during server rendering and hydration, then the data.
 * Other tabs pick up changes through the `storage` event.
 */

export class GuestStorageError extends Error {
  constructor() {
    super("This browser's storage is full. Delete something, or sign in to keep more.");
  }
}

/** Remembers which version of the guest data the user chose not to import. */
const IMPORT_DISMISSED_KEY = "notes.guest.import-dismissed";

let cache: { raw: string | null; data: GuestData } | null = null;
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked (privacy settings, sandboxed frame)
  }
}

function read(): GuestData {
  const raw = storage()?.getItem(GUEST_STORAGE_KEY) ?? null;
  if (cache?.raw !== raw) cache = { raw, data: parseGuestData(raw) };
  return cache.data;
}

function notify(): void {
  for (const listener of listeners) listener();
}

export function getGuestSnapshot(): GuestData {
  return read();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === GUEST_STORAGE_KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The signed-out data, or null until the browser has read it (server render, hydration). */
export function useGuestData(): GuestData | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** Apply a change and save it. Throws GuestStorageError when the browser refuses (quota). */
export function updateGuest(change: (d: GuestData) => GuestData): GuestData {
  const current = read();
  const next = change(current);
  if (next === current) return current;
  const raw = JSON.stringify(next);
  const store = storage();
  if (!store) throw new GuestStorageError();
  try {
    store.setItem(GUEST_STORAGE_KEY, raw);
  } catch {
    throw new GuestStorageError();
  }
  cache = { raw, data: next };
  notify();
  return next;
}

/** Forget all signed-out data (after it's been imported). */
export function clearGuest(): void {
  storage()?.removeItem(GUEST_STORAGE_KEY);
  cache = { raw: null, data: EMPTY_GUEST_DATA };
  notify();
}

export function importDismissedFor(): string | null {
  return storage()?.getItem(IMPORT_DISMISSED_KEY) ?? null;
}

export function dismissImport(savedAt: string): void {
  storage()?.setItem(IMPORT_DISMISSED_KEY, savedAt);
}
