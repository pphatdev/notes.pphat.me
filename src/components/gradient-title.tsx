/**
 * Editorial heading text: the last word set in serif italic, in the primary colour
 * ("Find a note, jump to a *bookmark*"). A single word gets the accent on its own.
 */
export function GradientTitle({ text }: { text: string }) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return <span className="type-accent">{text}</span>;
  return (
    <>
      {text.slice(0, i)} <span className="type-accent">{text.slice(i + 1)}</span>
    </>
  );
}
