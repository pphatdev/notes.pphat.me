import { faviconSrc } from "@/lib/favicon";
import { linkDomain } from "@/lib/links";

/**
 * A link's site icon on a neutral tile. /favicons always answers with an image
 * (the site's icon or a letter tile), so no client-side fallback is needed.
 */
export function SiteIcon({ url, size = "md" }: { url: string; size?: "sm" | "md" }) {
  const src = faviconSrc(url);
  const tile = size === "md" ? "size-10 rounded-lg" : "size-8 rounded-lg";
  const img = size === "md" ? "size-5" : "size-4";

  return (
    <span aria-hidden="true" className={`grid ${tile} shrink-0 place-items-center border border-border-subtle bg-surface-lowest`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny same-origin icon; next/image adds nothing here
        <img src={src} alt="" width={20} height={20} loading="lazy" decoding="async" className={img} />
      ) : (
        <span className="font-serif text-[17px] text-primary uppercase">{linkDomain(url).charAt(0) || "·"}</span>
      )}
    </span>
  );
}
