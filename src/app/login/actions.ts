"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNextPath } from "@/lib/auth-utils";
import { NOT_DOMAIN_OWNER_ERROR, signIn } from "@/lib/session";

const loginInput = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(1024),
  next: z.string().optional(),
});

export interface LoginState {
  error: string | null;
  email: string;
  /** Signed in fine, but on someone else's domain: offer notes.pphat.me instead. */
  notOwner?: boolean;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginInput.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { error: "Enter your email and password.", email };

  const error = await signIn(parsed.data.email, parsed.data.password);
  if (error) return { error, email, notOwner: error === NOT_DOMAIN_OWNER_ERROR };
  redirect(safeNextPath(parsed.data.next));
}
