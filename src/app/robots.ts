import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isCustomHost } from "@/lib/domain";
import { PRIVATE_PATHS, SITE_URL } from "@/lib/seo";

/**
 * Index the public pages (home, extension); keep personal pages and endpoints out.
 * A user's own domain is the same app under another name: keep it out of search entirely.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (isCustomHost((await headers()).get("host"))) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
