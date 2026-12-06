import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { GradientTitle } from "@/components/gradient-title";
import { DEFAULT_HOST, hostName } from "@/lib/domain";
import { api } from "@/lib/api";
import { notesDomainOrNullSchema, type NotesDomain } from "@/lib/schemas";
import { PRIVATE_ROBOTS } from "@/lib/seo";
import { hasSession, loadWithSession } from "@/lib/session";
import { addDomain, checkDomain, removeDomain } from "./actions";

export const metadata: Metadata = { title: "Your domain", robots: PRIVATE_ROBOTS };

const ERRORS: Record<string, string> = {
  invalid: "That isn't a domain you can use. Enter one you own, like notes.example.com.",
  taken: "That domain is already in use.",
  "has-domain": "You already have a domain. Remove it first to use another one.",
  disabled: "Custom domains aren't switched on yet. Try again later.",
  missing: "You haven't added a domain.",
  cloudflare: "Couldn't reach Cloudflare. Try again in a moment.",
};

const STATE: Record<NotesDomain["state"], { label: string; className: string; text: string }> = {
  pending: {
    label: "Waiting for DNS",
    className: "bg-surface-high text-on-surface",
    text: "Add the CNAME record below at your DNS provider. Cloudflare then verifies the domain and issues its certificate, usually within minutes (DNS can take up to a day).",
  },
  active: {
    label: "Live",
    className: "bg-primary text-on-primary",
    text: "Your domain is live. Sign in there with your email and password.",
  },
  failed: {
    label: "Needs attention",
    className: "bg-error-container text-on-error-container",
    text: "Cloudflare couldn't verify the domain. Check the records below, then check again. If it keeps failing, remove the domain and add it again.",
  },
};

/**
 * Use the app on a domain of your own. Everyone has notes.pphat.me; a domain added here
 * CNAMEs to us and Cloudflare for SaaS verifies it. Plain forms, so it works before hydration.
 */
export default async function DomainPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; value?: string; remove?: string; checked?: string; removed?: string }>;
}) {
  if (!(await hasSession())) {
    return (
      <main className="card mx-auto max-w-lg space-y-3 p-6">
        <h1 className="type-headline">Custom domains need an account</h1>
        <p className="text-on-surface-variant">Sign in to use Index on a domain of your own, like notes.example.com.</p>
        <div className="flex gap-2">
          <Link href="/login?next=/domain" prefetch={false} className="btn-primary">
            Sign in
          </Link>
          <Link href="/" prefetch={false} className="btn-secondary">
            Back home
          </Link>
        </div>
      </main>
    );
  }

  const params = await searchParams;
  const domain = await loadWithSession("/domain", () => api("/notes-domain", notesDomainOrNullSchema));
  const host = hostName((await headers()).get("host"));
  const errorText = params.error ? ERRORS[params.error] : undefined;
  const onIt = domain && domain.hostname === host;

  return (
    <main className="max-w-2xl space-y-10">
      <header className="space-y-3">
        <p className="eyebrow">Settings</p>
        <h1 className="type-display">
          <GradientTitle text="Your domain" />
        </h1>
        <p className="text-on-surface-variant">
          Index always works on <span className="type-mono">{DEFAULT_HOST}</span>. You can also open it on a domain you own, like{" "}
          <span className="type-mono">notes.example.com</span>.
        </p>
      </header>

      {errorText ? (
        <p role="alert" className="rounded-md bg-error-container px-4 py-3 text-on-error-container">
          {errorText}
        </p>
      ) : null}
      {params.removed ? (
        <p role="status" className="rounded-md bg-surface-high px-4 py-3">
          Domain removed. You can delete its DNS record now.
        </p>
      ) : null}

      {!domain ? (
        <form action={addDomain} className="card space-y-4 p-5">
          <div>
            <label htmlFor="hostname" className="font-medium">
              Domain
            </label>
            <p className="type-body-sm text-muted">
              Your own domain (example.com) or a subdomain (notes.example.com). For example.com, your DNS provider needs to allow a CNAME on the root (Cloudflare does).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              id="hostname"
              name="hostname"
              required
              maxLength={253}
              defaultValue={params.value ?? ""}
              placeholder="notes.example.com"
              autoComplete="off"
              spellCheck={false}
              className="field min-w-0 flex-1"
            />
            <button type="submit" className="btn-primary">
              Add domain
            </button>
          </div>
        </form>
      ) : (
        <section aria-labelledby="domain-heading" className="space-y-6">
          <div className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="domain-heading" className="type-mono min-w-0 flex-1 truncate text-[17px] font-medium">
                {domain.state === "active" ? (
                  <a href={domain.url} className="hover:text-primary hover:underline">
                    {domain.hostname}
                  </a>
                ) : (
                  domain.hostname
                )}
              </h2>
              <span className={`rounded px-2 py-0.5 type-label ${STATE[domain.state].className}`}>{STATE[domain.state].label}</span>
            </div>
            <p className="text-on-surface-variant">{STATE[domain.state].text}</p>
            {domain.state !== "active" && domain.errors.length ? (
              <ul className="type-body-sm list-disc space-y-1 pl-5 text-muted">
                {domain.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <form action={checkDomain}>
                <button type="submit" className="btn-secondary">
                  Check now
                </button>
              </form>
              <span className="type-body-sm text-muted">
                {params.checked ? "Checked just now." : domain.checkedAt ? `Last checked ${new Date(domain.checkedAt).toUTCString()}.` : null}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-[17px] font-semibold">DNS records</h3>
            <div className="overflow-x-auto rounded-md border border-border-subtle">
              <table className="w-full text-left type-body-sm">
                <thead className="bg-surface-low text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Value</th>
                    <th className="px-3 py-2 font-medium">Needed</th>
                  </tr>
                </thead>
                <tbody>
                  {domain.records.map((r) => (
                    <tr key={`${r.type}-${r.name}`} className="border-t border-border-subtle align-top">
                      <td className="px-3 py-2 type-mono">{r.type}</td>
                      <td className="px-3 py-2 type-mono break-all">{r.name}</td>
                      <td className="px-3 py-2 type-mono break-all">{r.value}</td>
                      <td className="px-3 py-2">{r.required ? "Yes" : "Only if verification stalls"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="type-body-sm text-muted">
              If your DNS is on Cloudflare, set the CNAME to <strong>DNS only</strong> (grey cloud). On your domain, sign in with email: GitHub sign-in
              only works on {DEFAULT_HOST}.
            </p>
          </div>

          <div className="space-y-3 border-t border-border-subtle pt-6">
            <h3 className="text-[17px] font-semibold">Remove domain</h3>
            {params.remove ? (
              <form action={removeDomain} className="card space-y-3 border-error p-5">
                <p>
                  Remove <span className="type-mono">{domain.hostname}</span>? It stops working right away and its certificate is deleted. Your notes,
                  tasks and bookmarks aren&apos;t touched, and you can add a domain again later.
                  {onIt ? " You're on this domain now, so you'll need to continue on " + DEFAULT_HOST + "." : ""}
                </p>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary bg-error text-on-error hover:bg-error">
                    Remove domain
                  </button>
                  <Link href="/domain" prefetch={false} className="btn-secondary">
                    Cancel
                  </Link>
                </div>
              </form>
            ) : (
              <Link href="/domain?remove=1" prefetch={false} className="btn-secondary">
                Remove…
              </Link>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
