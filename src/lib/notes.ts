/** Display helpers for notes. */

/**
 * Plain-text excerpt: the content minus the line used as the display title,
 * with common Markdown markers stripped and whitespace collapsed.
 */
export function noteExcerpt(note: { title: string; content: string }, max = 280): string {
  const lines = note.content.split("\n");
  if (!note.title.trim()) {
    const first = lines.findIndex((l) => l.trim());
    if (first >= 0) lines.splice(first, 1);
  }
  return lines
    .join(" ")
    .replace(/^\s*#+\s*/gm, "")
    .replace(/(^|\s)[-*+]\s+(\[[ x]\]\s+)?/g, "$1")
    .replace(/[*_`>]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/**
 * Display title for a note: its title, else the first non-empty line of content.
 */
export function noteDisplayTitle(note: { title: string; content: string }): string {
  if (note.title.trim()) return note.title.trim();
  const firstLine = note.content.split("\n").find((l) => l.trim())?.trim() ?? "";
  return firstLine.replace(/^#+\s*/, "").slice(0, 80) || "Untitled";
}
