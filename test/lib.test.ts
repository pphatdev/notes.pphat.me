import { describe, expect, it } from "vitest";
import { accessTokenMaxAge, githubStartUrl, isSameOrigin, safeNextPath } from "@/lib/auth-utils";
import { addDays, dayLabel, isCalendarDate, longDay, relativeTime, shortDay, todayIn } from "@/lib/date";
import { DEFAULT_FOLDER_STYLE, FOLDER_COLORS, folderMeta, folderStyle, isFolderColor, toFolders, UNCATEGORISED } from "@/lib/folders";
import { faviconSrc, iconHost, linkIconSrc, monogramSvg, trustedTechLogo } from "@/lib/favicon";
import { linkDisplayTitle, linkDomain, normalizeLinkInput, safeHref } from "@/lib/links";
import { noteDisplayTitle, noteExcerpt, noteTags, withTags } from "@/lib/notes";

describe("safeNextPath", () => {
  it.each(["/", "/notes", "/notes/abc?x=1", "/?date=2026-12-05"])("keeps same-site path %s", (p) => {
    expect(safeNextPath(p)).toBe(p);
  });

  it.each([undefined, null, "", "notes", "https://evil.test", "//evil.test", "/\\evil.test", "/a\r\nSet-Cookie: x"])(
    "rejects %j",
    (p) => {
      expect(safeNextPath(p)).toBe("/");
    },
  );
});

describe("accessTokenMaxAge", () => {
  const jwt = (payload: object) =>
    `h.${btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.s`;

  it("expires the cookie a minute before the token", () => {
    expect(accessTokenMaxAge(jwt({ exp: 1_000 + 900 }), 1_000)).toBe(840);
  });

  it("never goes negative", () => {
    expect(accessTokenMaxAge(jwt({ exp: 1_000 }), 2_000)).toBe(0);
  });

  it.each(["garbage", "a.b.c", jwt({ sub: "x" })])("falls back to 14 minutes for %s", (t) => {
    expect(accessTokenMaxAge(t, 0)).toBe(14 * 60);
  });
});

describe("dates", () => {
  it("validates real calendar days only", () => {
    expect(isCalendarDate("2026-12-05")).toBe(true);
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(isCalendarDate("2026-02-29")).toBe(false);
    expect(isCalendarDate("2026-13-01")).toBe(false);
    expect(isCalendarDate("5/12/2026")).toBe(false);
    expect(isCalendarDate(20261205)).toBe(false);
  });

  it("computes today in the given timezone", () => {
    // 2026-12-05 20:00 UTC is already 2026-12-06 in Phnom Penh (UTC+7).
    const now = new Date("2026-12-05T20:00:00Z");
    expect(todayIn("Asia/Phnom_Penh", now)).toBe("2026-12-06");
    expect(todayIn("UTC", now)).toBe("2026-12-05");
  });

  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("labels days relative to today", () => {
    expect(dayLabel("2026-12-05", "2026-12-05")).toBe("Today");
    expect(dayLabel("2026-12-04", "2026-12-05")).toBe("Yesterday");
    expect(dayLabel("2026-12-06", "2026-12-05")).toBe("Tomorrow");
    expect(dayLabel("2026-12-09", "2026-12-05")).toBe("Wed 9 Dec");
    expect(dayLabel("2027-01-09", "2026-12-05")).toBe("Sat 9 Jan 2027");
  });
});

describe("noteDisplayTitle", () => {
  it("prefers the title", () => {
    expect(noteDisplayTitle({ title: "  Plan ", content: "body" })).toBe("Plan");
  });

  it("falls back to the first content line without heading marks", () => {
    expect(noteDisplayTitle({ title: "", content: "\n\n## Groceries\n- rice" })).toBe("Groceries");
  });

  it("says Untitled when empty", () => {
    expect(noteDisplayTitle({ title: "", content: "  \n " })).toBe("Untitled");
  });
});

describe("relativeTime", () => {
  const now = new Date("2026-12-05T10:00:00Z"); // 17:00 in Phnom Penh
  const tz = "Asia/Phnom_Penh";

  it.each([
    ["2026-12-05T09:59:30Z", "just now"],
    ["2026-12-05T09:15:00Z", "45m ago"],
    ["2026-12-05T01:00:00Z", "9h ago"],
    ["2026-12-04T12:00:00Z", "Yesterday"],
    ["2026-11-20T12:00:00Z", "Nov 20"],
    ["2025-11-20T12:00:00Z", "Nov 20, 2025"],
  ])("%s → %s", (iso, expected) => {
    expect(relativeTime(iso, tz, now)).toBe(expected);
  });

  it("uses the app timezone's calendar day, not UTC's", () => {
    // 16:30 UTC on Dec 4 is 23:30 Dec 4 in Phnom Penh; now is 06:00 Dec 6 there.
    expect(relativeTime("2026-12-04T16:30:00Z", tz, new Date("2026-12-05T23:00:00Z"))).toBe("Dec 4");
  });
});

describe("day formats", () => {
  it("shortDay adds the year only when it differs", () => {
    expect(shortDay("2026-12-04", "2026-12-05")).toBe("Dec 4");
    expect(shortDay("2025-12-04", "2026-12-05")).toBe("Dec 4, 2025");
  });

  it("longDay spells out the day", () => {
    expect(longDay("2026-12-05")).toBe("Saturday, December 5");
  });
});

describe("noteExcerpt", () => {
  it("drops the line used as the title and strips markdown", () => {
    expect(noteExcerpt({ title: "", content: "## Groceries\n- rice\n- **eggs**" })).toBe("rice eggs");
  });

  it("keeps all content when the note has a title", () => {
    expect(noteExcerpt({ title: "Plan", content: "# Goals\n- [ ] ship" })).toBe("Goals ship");
  });

  it("caps the length", () => {
    expect(noteExcerpt({ title: "x", content: "a".repeat(500) }, 10)).toHaveLength(10);
  });
});

describe("links", () => {
  it.each([
    ["https://hono.dev/docs", "https://hono.dev/docs"],
    ["http://localhost:3000/x", "http://localhost:3000/x"],
    ["javascript:alert(1)", null],
    ["data:text/html,hi", null],
    ["not a url", null],
  ])("safeHref(%s) → %s", (input, expected) => {
    expect(safeHref(input)).toBe(expected);
  });

  it.each([
    ["hono.dev/docs", "https://hono.dev/docs"],
    ["  https://example.com  ", "https://example.com/"],
    ["localhost:3001", null], // parsed as scheme "localhost:" → not http(s)
    ["javascript:alert(1)", null],
    ["just words", null],
    ["", null],
  ])("normalizeLinkInput(%j) → %s", (input, expected) => {
    expect(normalizeLinkInput(input)).toBe(expected);
  });

  it("shows the domain without www", () => {
    expect(linkDomain("https://www.example.com/a")).toBe("example.com");
  });

  it("falls back to domain + path when there is no title", () => {
    expect(linkDisplayTitle({ title: "", url: "https://www.example.com/docs/" })).toBe("example.com/docs");
    expect(linkDisplayTitle({ title: "", url: "https://example.com/" })).toBe("example.com");
    expect(linkDisplayTitle({ title: " Docs ", url: "https://example.com/" })).toBe("Docs");
  });
});

describe("note tags", () => {
  it("finds #tags but not markdown headings", () => {
    expect(noteTags("# Heading\nShip it #Dev and #design.\n#dev again")).toEqual(["dev", "design"]);
  });

  it("appends chosen tags once, on their own line", () => {
    expect(withTags("Body", ["dev", "Idea"])).toBe("Body\n\n#dev #idea");
    expect(withTags("Body #dev", ["dev"])).toBe("Body #dev");
    expect(withTags("", ["meeting"])).toBe("#meeting");
    expect(withTags("Body", ["bad tag!"])).toBe("Body");
  });

  it("keeps tags out of excerpts and derived titles", () => {
    const note = { title: "", content: "Plan release\nCheck builds\n\n#dev #release" };
    expect(noteDisplayTitle(note)).toBe("Plan release");
    expect(noteExcerpt(note)).toBe("Check builds");
  });
});

describe("site icons", () => {
  it.each([
    ["Hono.dev", "hono.dev"],
    ["www.enpass.io", "www.enpass.io"],
    ["top10.owasp.org.", "top10.owasp.org"],
    ["xn--bcher-kva.example", "xn--bcher-kva.example"],
  ])("accepts hostname %s", (input, host) => {
    expect(iconHost(input)).toBe(host);
  });

  it.each(["", "localhost", "127.0.0.1", "[::1]", "a..b", "-bad.com", "bad-.com", "evil.com/x", "evil.com:8080", "u@evil.com", "a b.com", "../x.com"])(
    "rejects %s",
    (input) => {
      expect(iconHost(input)).toBeNull();
    },
  );

  it("builds a same-origin src from a link URL", () => {
    expect(faviconSrc("https://www.skills.sh/briiirussell/x?y=1")).toBe("/favicons/www.skills.sh");
    expect(faviconSrc("http://192.168.1.1/admin")).toBeNull();
    expect(faviconSrc("not a url")).toBeNull();
  });

  it("letter tile shows the first letter without www", () => {
    expect(monogramSvg("www.enpass.io")).toContain(">E</text>");
  });
});

describe("link icon source", () => {
  const base = { id: "4f1c2b8e-1d7a-4c39-9a51-0d2e7c1f6a10", url: "https://www.enpass.io/" };

  it("uses the site's favicon by default", () => {
    expect(linkIconSrc({ ...base, icon: { kind: "auto" } })).toBe("/favicons/www.enpass.io");
  });

  it("uses uploads only from raw.githubusercontent.com, else falls back to the favicon", () => {
    const up = (url: string) => linkIconSrc({ ...base, icon: { kind: "upload", url } });
    const raw = "https://raw.githubusercontent.com/pphatdev/assets/main/link-icons/ab12.png";
    expect(up(raw)).toBe(raw);
    expect(up("https://evil.test/x.png")).toBe("/favicons/www.enpass.io");
    expect(up("javascript:alert(1)")).toBe("/favicons/www.enpass.io");
  });

  it("uses tech logos only from pphat.me, else falls back to the favicon", () => {
    const tech = (logoUrl: string) => linkIconSrc({ ...base, icon: { kind: "tech", techId: 1, name: "Bun", logoUrl } });
    expect(tech("https://pphat.me/assets/brands/stacks/bun.svg")).toBe("https://pphat.me/assets/brands/stacks/bun.svg");
    expect(tech("https://evil.test/bun.svg")).toBe("/favicons/www.enpass.io");
    expect(tech("javascript:alert(1)")).toBe("/favicons/www.enpass.io");
  });

  it.each(["http://pphat.me/x.svg", "https://pphat.me.evil.test/x.svg", "https://user@evil.test/x", "not a url"])(
    "does not trust %s as a tech logo",
    (u) => {
      expect(trustedTechLogo(u)).toBeNull();
    },
  );
});

describe("folder colours", () => {
  it("accepts palette keys only", () => {
    for (const c of FOLDER_COLORS) expect(isFolderColor(c)).toBe(true);
    for (const v of ["", "Red", "#f00", "red; color:x", null, 3]) expect(isFolderColor(v)).toBe(false);
  });

  it("falls back to the default style", () => {
    expect(folderStyle(null)).toBe(DEFAULT_FOLDER_STYLE);
    expect(folderStyle("violet").icon).toContain("violet");
  });
});

describe("githubStartUrl", () => {
  it("points at the API's GitHub start endpoint with an encoded return_to", () => {
    const url = new URL(githubStartUrl("https://api.pphat.me", "https://notes.pphat.me/auth/callback"));
    expect(url.origin + url.pathname).toBe("https://api.pphat.me/v1/api/auth/github");
    expect(url.searchParams.get("return_to")).toBe("https://notes.pphat.me/auth/callback");
  });
});

describe("isSameOrigin", () => {
  it("accepts a matching Origin", () => {
    expect(isSameOrigin("https://notes.pphat.me", null, "notes.pphat.me")).toBe(true);
  });

  it.each([
    ["https://evil.test", null],
    ["https://notes.pphat.me.evil.test", null],
    ["not a url", null],
  ])("rejects Origin %s", (origin, site) => {
    expect(isSameOrigin(origin, site, "notes.pphat.me")).toBe(false);
  });

  it("without Origin, trusts only Sec-Fetch-Site: same-origin", () => {
    expect(isSameOrigin(null, "same-origin", "notes.pphat.me")).toBe(true);
    expect(isSameOrigin(null, "cross-site", "notes.pphat.me")).toBe(false);
    expect(isSameOrigin(null, null, "notes.pphat.me")).toBe(false);
  });
});

describe("toFolders", () => {
  const at = "2026-12-01T00:00:00.000Z";
  const link = (id: string, category: string, pinned = false) => ({
    id,
    url: `https://${id}.test`,
    title: id,
    category,
    pinned,
    icon: { kind: "auto" as const },
    createdAt: at,
    updatedAt: at,
  });

  it("groups by folder A–Z, uncategorised last, keeping link order and colours", () => {
    const folders = toFolders(
      [link("a", "dev", true), link("b", ""), link("c", "Design"), link("d", "dev"), link("e", "  ")],
      folderMeta([{ name: "dev", color: "violet" }]),
    );
    expect(folders.map((f) => f.name)).toEqual(["Design", "dev", UNCATEGORISED]);
    expect(folders[1]).toMatchObject({ links: [{ id: "a" }, { id: "d" }], pinnedLinks: 1, color: "violet", pinned: false });
    expect(folders[2]!.links.map((l) => l.id)).toEqual(["b", "e"]);
    expect(folders[0]!.color).toBeNull();
  });

  it("lists pinned folders first, A–Z among themselves", () => {
    const folders = toFolders(
      [link("a", "Alpha"), link("b", "Beta"), link("c", "Zeta"), link("d", "Mid"), link("e", "")],
      folderMeta([
        { name: "Zeta", color: null, pinned: true },
        { name: "Mid", color: null, pinned: true },
      ]),
    );
    expect(folders.map((f) => [f.name, f.pinned])).toEqual([
      ["Mid", true],
      ["Zeta", true],
      ["Alpha", false],
      ["Beta", false],
      [UNCATEGORISED, false],
    ]);
  });
});
