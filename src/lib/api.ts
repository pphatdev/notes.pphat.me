import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import type { z } from "zod";

/**
 * Server-side client for api.pphat.me. The browser never sees the API or the
 * tokens: they live in httpOnly cookies on this origin and are attached here.
 */

export const ACCESS_COOKIE = "notes_at";
export const REFRESH_COOKIE = "notes_rt";

/**
 * The call needs a (new) session.
 * - `missing`: no access token cookie (expired or never set) → try a refresh.
 * - `rejected`: the API refused the token we sent → the session is gone; sign in again.
 */
export class AuthRequiredError extends Error {
  constructor(public readonly reason: "missing" | "rejected") {
    super(`Authentication required (${reason})`);
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Low-level request to `/v1/api{path}`. In production it goes through the
 * `API` service binding; in `next dev` it uses `API_URL` over HTTP.
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const url = new URL(`/v1/api${path}`, env.API_URL);
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("User-Agent", "notes.pphat.me");

  const binding = process.env.NODE_ENV === "production" ? env.API : undefined;
  const request = new Request(url, { ...init, headers });
  return binding ? binding.fetch(request) : fetch(request, { cache: "no-store" });
}

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON body. */
  body?: unknown;
  /** Binary body (e.g. an uploaded icon), sent as-is with `contentType`. */
  raw?: { body: ArrayBuffer; contentType: string };
}

async function authedRequest(path: string, { method = "GET", body, raw }: ApiOptions): Promise<Response> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) throw new AuthRequiredError("missing");

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  let payload: BodyInit | undefined;
  if (raw) {
    headers["Content-Type"] = raw.contentType;
    payload = raw.body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await apiFetch(path, { method, headers, body: payload });

  if (res.status === 401) throw new AuthRequiredError("rejected");
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
    throw new ApiError(res.status, typeof data?.error === "string" ? data.error : `API error ${res.status}`);
  }
  return res;
}

/**
 * Authenticated call whose JSON response is validated against `schema`.
 */
export async function api<T>(path: string, schema: z.ZodType<T>, options: ApiOptions = {}): Promise<T> {
  const res = await authedRequest(path, options);
  return schema.parse(await res.json());
}

/**
 * Authenticated call with no response body (DELETE → 204).
 */
export async function apiNoContent(path: string, options: ApiOptions): Promise<void> {
  await authedRequest(path, options);
}
