import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "../security-headers.mjs";
import { GOOGLE_SEARCH_URL, googleSearchUrl } from "@/lib/web-search";

describe("googleSearchUrl", () => {
  it("encodes the query", () => {
    expect(googleSearchUrl("  cloudflare d1 & turso ")).toBe("https://www.google.com/search?q=cloudflare+d1+%26+turso");
  });
});

describe("content security policy", () => {
  it("lets the search form submit to Google, and nowhere else off-site", () => {
    const formAction = contentSecurityPolicy().split("; ").find((d) => d.startsWith("form-action "));
    expect(formAction).toBe(`form-action 'self' ${new URL(GOOGLE_SEARCH_URL).origin}`);
  });
});
