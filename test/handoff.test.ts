import { describe, expect, it } from "vitest";
import {
  HANDOFF_TTL_MS,
  decodePending,
  encodePending,
  handoffSecret,
  isNonce,
  newNonce,
  openHandoff,
  sealHandoff,
  type HandoffPayload,
} from "@/lib/handoff";

const SECRET = "s".repeat(40);
const nonce = newNonce();
const payload = (over: Partial<HandoffPayload> = {}): HandoffPayload => ({
  accessToken: "at",
  refreshToken: "rt",
  host: "leatsophat.com",
  nonce,
  next: "/today",
  exp: Date.now() + HANDOFF_TTL_MS,
  ...over,
});

describe("session handoff", () => {
  it("opens on the right host, in the browser holding the nonce, before it expires", async () => {
    const blob = await sealHandoff(payload(), SECRET);
    expect(blob).not.toContain("rt"); // sealed, not just encoded
    expect(await openHandoff(blob, SECRET, { host: "leatsophat.com", nonce })).toMatchObject({ accessToken: "at", refreshToken: "rt", next: "/today" });
  });

  it("refuses another host, another browser, another secret, or an expired blob", async () => {
    const blob = await sealHandoff(payload(), SECRET);
    expect(await openHandoff(blob, SECRET, { host: "evil.example", nonce })).toBeNull();
    expect(await openHandoff(blob, SECRET, { host: "leatsophat.com", nonce: newNonce() })).toBeNull();
    expect(await openHandoff(blob, SECRET, { host: "leatsophat.com", nonce: undefined })).toBeNull();
    expect(await openHandoff(blob, "x".repeat(40), { host: "leatsophat.com", nonce })).toBeNull();
    expect(await openHandoff(blob, SECRET, { host: "leatsophat.com", nonce }, Date.now() + HANDOFF_TTL_MS + 1)).toBeNull();
  });

  it("refuses tampered or malformed blobs", async () => {
    const blob = await sealHandoff(payload(), SECRET);
    const [iv, data = ""] = blob.split(".");
    const flipped = `${iv}.${data.slice(0, -2)}${data.endsWith("A") ? "B" : "A"}${data.slice(-1)}`;
    for (const bad of [flipped, `${blob}.x`, "nope", "", 42, null, "a".repeat(9000)]) {
      expect(await openHandoff(bad, SECRET, { host: "leatsophat.com", nonce }), String(bad).slice(0, 20)).toBeNull();
    }
  });

  it("needs a long enough secret", () => {
    expect(handoffSecret(undefined)).toBeNull();
    expect(handoffSecret("short")).toBeNull();
    expect(handoffSecret(SECRET)).toBe(SECRET);
  });

  it("makes 128-bit hex nonces", () => {
    expect(isNonce(nonce)).toBe(true);
    expect(newNonce()).not.toBe(nonce);
    expect(isNonce("xyz")).toBe(false);
  });
});

describe("pending GitHub sign-in cookie", () => {
  it("stays a plain path for notes.pphat.me sign-ins", () => {
    expect(encodePending({ next: "/today" })).toBe("/today");
    expect(decodePending("/today")).toEqual({ next: "/today" });
  });

  it("carries the domain and nonce for a handoff", () => {
    const value = encodePending({ next: "/", handoff: { host: "leatsophat.com", nonce } });
    expect(decodePending(value)).toEqual({ next: "/", handoff: { host: "leatsophat.com", nonce } });
  });

  it("drops a handoff with a bad nonce, and falls back to / on junk", () => {
    expect(decodePending(JSON.stringify({ next: "/x", handoff: { host: "a.com", nonce: "bad" } }))).toEqual({ next: "/x" });
    expect(decodePending("{not json")).toEqual({ next: "/" });
  });
});
