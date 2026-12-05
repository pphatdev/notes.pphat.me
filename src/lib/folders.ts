import type { Link } from "./schemas";

/** Folder (link category) colours. Keys match the API's palette; classes are written out in
 * full so Tailwind sees them. `dark:` follows prefers-color-scheme, like the theme tokens. */

export const FOLDER_COLORS = ["red", "orange", "amber", "green", "teal", "blue", "violet", "pink", "slate"] as const;
export type FolderColor = (typeof FOLDER_COLORS)[number];

interface FolderStyle {
  label: string;
  /** Folder icon colour. */
  icon: string;
  /** Tree guide line next to the folder's links. */
  line: string;
  /** Picker swatch. */
  swatch: string;
}

export const FOLDER_STYLES: Record<FolderColor, FolderStyle> = {
  red: { label: "Red", icon: "text-red-600 dark:text-red-400", line: "border-red-500/40", swatch: "bg-red-500" },
  orange: { label: "Orange", icon: "text-orange-600 dark:text-orange-400", line: "border-orange-500/40", swatch: "bg-orange-500" },
  amber: { label: "Amber", icon: "text-amber-600 dark:text-amber-400", line: "border-amber-500/40", swatch: "bg-amber-500" },
  green: { label: "Green", icon: "text-green-600 dark:text-green-400", line: "border-green-500/40", swatch: "bg-green-500" },
  teal: { label: "Teal", icon: "text-teal-600 dark:text-teal-400", line: "border-teal-500/40", swatch: "bg-teal-500" },
  blue: { label: "Blue", icon: "text-blue-600 dark:text-blue-400", line: "border-blue-500/40", swatch: "bg-blue-500" },
  violet: { label: "Violet", icon: "text-violet-600 dark:text-violet-400", line: "border-violet-500/40", swatch: "bg-violet-500" },
  pink: { label: "Pink", icon: "text-pink-600 dark:text-pink-400", line: "border-pink-500/40", swatch: "bg-pink-500" },
  slate: { label: "Slate", icon: "text-slate-600 dark:text-slate-400", line: "border-slate-500/40", swatch: "bg-slate-500" },
};

export const DEFAULT_FOLDER_STYLE: Omit<FolderStyle, "label"> = {
  icon: "text-tertiary",
  line: "border-border-subtle",
  swatch: "bg-tertiary",
};

export function folderStyle(color: FolderColor | null | undefined): Omit<FolderStyle, "label"> {
  return color ? FOLDER_STYLES[color] : DEFAULT_FOLDER_STYLE;
}

export function isFolderColor(value: unknown): value is FolderColor {
  return typeof value === "string" && (FOLDER_COLORS as readonly string[]).includes(value);
}

export const UNCATEGORISED = "Uncategorized";

/** Per-folder settings from the API (or guest storage). */
export interface FolderMeta {
  color: FolderColor | null;
  pinned: boolean;
}

export interface Folder {
  name: string;
  links: Link[];
  /** How many of its links are pinned. */
  pinnedLinks: number;
  color: FolderColor | null;
  /** The folder itself is pinned: listed first. */
  pinned: boolean;
}

/** Index API categories by name. */
export function folderMeta(categories: { name: string; color: FolderColor | null; pinned?: boolean }[]): Map<string, FolderMeta> {
  return new Map(categories.map((c) => [c.name, { color: c.color, pinned: Boolean(c.pinned) }]));
}

/**
 * Category folders: pinned folders first, then A–Z, with uncategorised links last.
 * Links keep their order (pinned, then newest).
 */
export function toFolders(links: Link[], meta: Map<string, FolderMeta>): Folder[] {
  const byName = new Map<string, Link[]>();
  for (const link of links) {
    const name = link.category.trim() || UNCATEGORISED;
    byName.set(name, [...(byName.get(name) ?? []), link]);
  }
  const folders = [...byName.entries()].map(([name, items]): Folder => {
    const m = meta.get(name);
    return { name, links: items, pinnedLinks: items.filter((l) => l.pinned).length, color: m?.color ?? null, pinned: name !== UNCATEGORISED && Boolean(m?.pinned) };
  });
  return folders.sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      (a.name === UNCATEGORISED ? 1 : b.name === UNCATEGORISED ? -1 : a.name.localeCompare(b.name, undefined, { sensitivity: "base" })),
  );
}
