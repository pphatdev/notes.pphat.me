"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, api, apiNoContent } from "@/lib/api";
import { normaliseDomainInput } from "@/lib/domain";
import { notesDomainSchema } from "@/lib/schemas";
import { runWithSession } from "@/lib/session";

/** API status → the error code /domain explains. */
function errorCode(err: unknown): string {
  if (!(err instanceof ApiError)) throw err;
  if (err.status === 422 || err.status === 400) return "invalid";
  if (err.status === 409) return err.message.startsWith("Remove") ? "has-domain" : "taken";
  if (err.status === 503) return "disabled";
  if (err.status === 404) return "missing";
  return "cloudflare";
}

export async function addDomain(formData: FormData): Promise<void> {
  const hostname = normaliseDomainInput(String(formData.get("hostname") ?? "")).slice(0, 253);
  if (!hostname) redirect("/domain?error=invalid");
  let error: string | null = null;
  try {
    await runWithSession(() => api("/notes-domain", notesDomainSchema, { method: "PUT", body: { hostname } }));
  } catch (err) {
    error = errorCode(err);
  }
  revalidatePath("/domain");
  redirect(error ? `/domain?${new URLSearchParams({ error, value: hostname })}` : "/domain");
}

export async function checkDomain(): Promise<void> {
  let error: string | null = null;
  try {
    await runWithSession(() => api("/notes-domain/check", notesDomainSchema, { method: "POST" }));
  } catch (err) {
    error = errorCode(err);
  }
  revalidatePath("/domain");
  redirect(error ? `/domain?error=${error}` : "/domain?checked=1");
}

export async function removeDomain(): Promise<void> {
  let error: string | null = null;
  try {
    await runWithSession(() => apiNoContent("/notes-domain", { method: "DELETE" }));
  } catch (err) {
    error = errorCode(err);
  }
  revalidatePath("/domain");
  redirect(error ? `/domain?error=${error}` : "/domain?removed=1");
}
