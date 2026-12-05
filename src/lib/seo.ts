import type { Metadata } from "next";

/** Public origin; absolute URLs in metadata, the sitemap and structured data use it. */
export const SITE_URL = "https://notes.pphat.me";
export const SITE_NAME = "Index";
export const SITE_TITLE = "Index: bookmarks, today's tasks and quick notes in one place";
export const SITE_DESCRIPTION =
  "A keyboard-first home for your bookmarks, today's tasks and quick notes. Works without an account, syncs when you sign in, and opens in every new tab.";

/** Personal pages (bookmarks, notes, tasks, search, sign-in): never indexed. */
export const PRIVATE_ROBOTS: Metadata["robots"] = { index: false, follow: false };

/** Paths crawlers may visit; everything else is personal or an endpoint. */
export const PUBLIC_PATHS = ["/", "/extension"] as const;

/** Paths kept out of robots.txt crawling. */
export const PRIVATE_PATHS = ["/auth/", "/favicons/", "/links", "/notes", "/search", "/today", "/domain", "/login", "/downloads/"] as const;

/** Shared Open Graph fields. Next replaces (doesn't merge) a page's openGraph, so pages spread this. */
export const OPEN_GRAPH = {
  type: "website",
  siteName: SITE_NAME,
  locale: "en_US",
  images: [{ url: "/og.png", width: 1200, height: 630, alt: "Index home: search, bookmarks, today's tasks and quick notes" }],
} satisfies NonNullable<Metadata["openGraph"]>;
