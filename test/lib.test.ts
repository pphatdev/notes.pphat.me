import { describe, expect, it } from "vitest";
import { accessTokenMaxAge, safeNextPath } from "@/lib/auth-utils";
import { addDays, dayLabel, isCalendarDate, todayIn } from "@/lib/date";
import { noteDisplayTitle } from "@/lib/notes";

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
