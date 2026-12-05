import { describe, expect, it } from "vitest";
import { DEFAULT_URL, normaliseUrl } from "../extension/shared.js";

describe("new-tab extension: start URL", () => {
  it("accepts https and local http", () => {
    expect(normaliseUrl(" https://notes.pphat.me ")).toBe(DEFAULT_URL);
    expect(normaliseUrl("https://notes.pphat.me/?lc=Dev")).toBe("https://notes.pphat.me/?lc=Dev");
    expect(normaliseUrl("http://localhost:3001")).toBe("http://localhost:3001/");
    expect(normaliseUrl("http://127.0.0.1:3001/today")).toBe("http://127.0.0.1:3001/today");
    expect(normaliseUrl("http://notes.localhost:3001")).toBe("http://notes.localhost:3001/");
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "http://notes.pphat.me", "http://192.168.1.5:3001", "notes.pphat.me", ""])(
    "refuses %j",
    (value) => {
      expect(normaliseUrl(value)).toBeNull();
    },
  );
});
