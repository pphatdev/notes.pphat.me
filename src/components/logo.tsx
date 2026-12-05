/** The pphat.me mark (the blog's transparent logo), switching with the colour scheme. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <picture>
      <source srcSet="/logo/logo-dark.png" media="(prefers-color-scheme: dark)" />
      <img src="/logo/logo-light.png" alt="" width={size} height={size} className="shrink-0" />
    </picture>
  );
}
