import { describe, expect, it } from "vitest";
import { defaultSignInUrl, hostName, isCustomHost, normaliseDomainInput } from "@/lib/domain";
import { notesDomainOrNullSchema } from "@/lib/schemas";

describe("isCustomHost", () => {
  it("is false on our own hosts and in development", () => {
    for (const host of ["notes.pphat.me", "NOTES.pphat.me:443", "notes-pphat-me.pphatdev.workers.dev", "localhost:3001", "127.0.0.1:8787", "[::1]:3001", "app.localhost", "", null]) {
      expect(isCustomHost(host), String(host)).toBe(false);
    }
  });

  it("is true on a user's own domain", () => {
    expect(isCustomHost("notes.example.com")).toBe(true);
    expect(isCustomHost("Notes.Example.com:443")).toBe(true);
    expect(isCustomHost("pphat.me")).toBe(true); // not the notes app's host
  });
});

describe("hostName", () => {
  it("drops the port and lowercases", () => {
    expect(hostName("Notes.Example.com:8443")).toBe("notes.example.com");
    expect(hostName("[::1]:3001")).toBe("[::1]");
    expect(hostName(undefined)).toBe("");
  });
});

describe("normaliseDomainInput", () => {
  it("takes the hostname out of whatever was pasted", () => {
    expect(normaliseDomainInput(" Notes.Example.com ")).toBe("notes.example.com");
    expect(normaliseDomainInput("https://notes.example.com/today?x=1")).toBe("notes.example.com");
    expect(normaliseDomainInput("notes.example.com.")).toBe("notes.example.com");
    expect(normaliseDomainInput("bücher.example")).toBe("xn--bcher-kva.example");
  });
});

describe("notesDomainOrNullSchema", () => {
  it("reads the API's domain, or null on notes.pphat.me", () => {
    expect(notesDomainOrNullSchema.parse(null)).toBeNull();
    const domain = notesDomainOrNullSchema.parse({
      hostname: "notes.example.com",
      url: "https://notes.example.com",
      state: "something-new",
      hostnameStatus: "pending",
      sslStatus: "pending_validation",
      records: [{ type: "CNAME", name: "notes.example.com", value: "custom.notes.pphat.me", required: true }],
      errors: [],
      createdAt: "2026-12-06T00:00:00.000Z",
      checkedAt: null,
    });
    expect(domain?.state).toBe("pending");
  });
});

describe("defaultSignInUrl", () => {
  it("points at the login page on notes.pphat.me", () => {
    expect(defaultSignInUrl()).toBe("https://notes.pphat.me/login");
  });

  it("keeps where the user was going", () => {
    expect(defaultSignInUrl("/notes/abc?tab=1")).toBe("https://notes.pphat.me/login?next=%2Fnotes%2Fabc%3Ftab%3D1");
  });
});
