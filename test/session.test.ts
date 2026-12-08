import { beforeEach, describe, expect, it, vi } from "vitest";

const apiFetch = vi.fn();
vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/api", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api")>()), apiFetch }));

const { API_UNREACHABLE_ERROR, signIn } = await import("@/lib/session");

describe("signIn", () => {
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it("returns a message instead of throwing when the API can't be reached", async () => {
    apiFetch.mockImplementation(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(signIn("a@example.com", "pw")).resolves.toBe(API_UNREACHABLE_ERROR);
  });

  it("passes the API's own error through", async () => {
    apiFetch.mockResolvedValue(Response.json({ error: "Invalid email or password" }, { status: 401 }));
    await expect(signIn("a@example.com", "pw")).resolves.toBe("Invalid email or password");
  });
});
