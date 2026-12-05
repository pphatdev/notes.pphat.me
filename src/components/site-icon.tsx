import { linkIconSrc } from "@/lib/favicon";
import { linkDomain } from "@/lib/links";
import type { LinkIcon } from "@/lib/schemas";

/**
 * A link's icon on a white tile (in both themes: many logos are dark and vanish on a dark card): its upload, its tech-stack logo, or the site's own
 * favicon. The same-origin icon routes always answer with an image (falling back to a
 * letter tile), so no client-side fallback is needed.
 */
export function SiteIcon({
  link,
  size = "md",
  remote = true,
}: {
  link: { id: string; url: string; icon: LinkIcon };
  size?: "xs" | "sm" | "md" | "lg";
  /** False when signed out: the icon routes need a session, so draw the letter tile. */
  remote?: boolean;
}) {
  const src = remote ? linkIconSrc(link) : null;
  const tile = { xs: "size-5 rounded-md", sm: "size-8 rounded-lg", md: "size-10 rounded-lg", lg: "size-14 rounded-xl" }[size];
  const img = { xs: "size-3.5", sm: "size-4", md: "size-5", lg: "size-8" }[size];

  return (
    <span aria-hidden="true" className={`grid ${tile} shrink-0 place-items-center border border-border-subtle bg-white`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny icon; next/image adds nothing here
        <img src={src} alt="" width={32} height={32} loading="lazy" decoding="async" className={`${img} object-contain`} />
      ) : (
        <span className={`font-semibold text-primary uppercase ${size === "xs" ? "text-[11px]" : "text-[17px]"}`}>{linkDomain(link.url).charAt(0) || "·"}</span>
      )}
    </span>
  );
}
