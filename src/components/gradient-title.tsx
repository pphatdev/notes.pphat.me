/**
 * Heading text in the pphat.me style: the last word in the sky → teal → green gradient
 * (as the blog's <Title>). A single word gets the gradient on its own.
 */
export function GradientTitle({ text }: { text: string }) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return <span className="text-gradient">{text}</span>;
  return (
    <>
      {text.slice(0, i)} <span className="text-gradient">{text.slice(i + 1)}</span>
    </>
  );
}
