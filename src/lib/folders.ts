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
