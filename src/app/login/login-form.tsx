"use client";

import { useActionState, useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { defaultSignInUrl } from "@/lib/domain";
import { loginAction, type LoginState } from "./actions";

/** Compact auth-card input: rounded rectangle, hairline border, faint inner lift. */
const INPUT =
  "h-10 w-full rounded border border-border-subtle bg-surface-lowest px-3 text-[14px] text-on-surface shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-[border-color,box-shadow] duration-120 ease-out placeholder:text-muted hover:border-border-strong focus:border-primary focus:shadow-[0_0_0_3px_var(--focus-ring)] focus:outline-none autofill:[-webkit-text-fill-color:var(--on-surface)] autofill:[transition:background-color_9999s]";
const LABEL = "text-[13px] font-medium text-on-surface";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { error: null, email: "" });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-1.5">
        <label htmlFor="login-email" className={LABEL}>
          Email address
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email address"
          required
          autoFocus
          defaultValue={state.email}
          className={INPUT}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="login-password" className={LABEL}>
          Password
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            className={`${INPUT} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-sm text-muted transition-colors duration-120 ease-out hover:text-on-surface"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
      </div>
      {state.error ? (
        <p role="alert" className="text-[13px] leading-5 text-error">
          {state.error}
          {state.notOwner ? (
            <>
              {" "}
              <a href={defaultSignInUrl(next)} className="font-medium text-primary underline-offset-2 hover:underline">
                Sign in on notes.pphat.me
              </a>
            </>
          ) : null}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="group relative flex h-10 w-full items-center justify-center gap-1.5 rounded bg-primary text-[14px] font-medium text-on-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_0_0_1px_var(--primary),0_1px_3px_rgb(0_0_0/0.2)] transition-[filter,opacity] duration-120 ease-out after:pointer-events-none after:absolute after:inset-0 after:rounded after:bg-linear-to-b after:from-white/10 after:to-transparent hover:brightness-110 disabled:opacity-70"
      >
        {pending ? "Signing in…" : "Continue"}
        {pending ? null : (
          <svg viewBox="0 0 16 16" className="size-3 transition-transform duration-120 ease-out group-hover:translate-x-0.5" aria-hidden="true">
            <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
    </form>
  );
}
