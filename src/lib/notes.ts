/** Display helpers for notes. */

/**
 * Display title for a note: its title, else the first non-empty line of content.
 */
export function noteDisplayTitle(note: { title: string; content: string }): string {
  if (note.title.trim()) return note.title.trim();
  const firstLine = note.content.split("\n").find((l) => l.trim())?.trim() ?? "";
  return firstLine.replace(/^#+\s*/, "").slice(0, 80) || "Untitled";
}
