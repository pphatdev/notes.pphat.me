/** Display helpers for notes. */

/** `#tag` tokens: a hash directly followed by a letter or digit (Markdown headings have a space). */
const TAG_RE = /(^|\s)#([\p{L}\p{N}][\p{L}\p{N}_-]{0,30})(?=$|[\s.,;:!?)])/gu;

/** Tags offered in the capture form before the user has any of their own. */
export const DEFAULT_TAGS = ["design", "dev", "meeting", "idea"] as const;

/**
 * Lower-cased, de-duplicated `#tags` found in a note's content, in order of appearance.
 */
export function noteTags(content: string): string[] {
  const seen = new Set<string>();
  for (const m of content.matchAll(TAG_RE)) seen.add(m[2]!.toLowerCase());
  return [...seen];
}

/**
 * Content with the chosen tags appended as a final `#a #b` line (skipping ones already present).
 */
export function withTags(content: string, tags: string[]): string {
  const existing = new Set(noteTags(content));
  const add = [...new Set(tags.map((t) => t.toLowerCase()))].filter((t) => /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,30}$/u.test(t) && !existing.has(t));
  if (!add.length) return content;
  const line = add.map((t) => `#${t}`).join(" ");
  return content.trim() ? `${content.trimEnd()}\n\n${line}` : line;
}

/**
 * Plain-text excerpt: the content minus the line used as the display title,
 * `#tags`, and common Markdown markers, with whitespace collapsed.
 */
export function noteExcerpt(note: { title: string; content: string }, max = 280): string {
  const lines = note.content.split("\n");
  if (!note.title.trim()) {
    const first = lines.findIndex((l) => l.replace(TAG_RE, "").trim());
    if (first >= 0) lines.splice(first, 1);
  }
  return lines
    .map((l) =>
      l
        .replace(TAG_RE, "$1")
        .replace(/^\s*#+\s+/, "")
        .replace(/^\s*[-*+]\s+(\[[ x]\]\s+)?/, ""),
    )
    .join(" ")
    .replace(/[*_`>]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/**
 * Display title for a note: its title, else the first non-empty line of content (tags ignored).
 */
export function noteDisplayTitle(note: { title: string; content: string }): string {
  if (note.title.trim()) return note.title.trim();
  const firstLine =
    note.content
      .split("\n")
      .map((l) => l.replace(TAG_RE, "$1").trim())
      .find(Boolean) ?? "";
  return firstLine.replace(/^#+\s*/, "").slice(0, 80) || "Untitled";
}
