import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChevronLeftIcon, SearchIcon } from "@/components/icons";
import { SiteIcon } from "@/components/site-icon";
import { ApiError, api } from "@/lib/api";
import { faviconSrc, trustedTechLogo } from "@/lib/favicon";
import { linkDisplayTitle, linkDomain } from "@/lib/links";
import { LINK_ICON_MAX_BYTES, linkSchema, techStackListSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import { setLinkIcon } from "../../../actions";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Bookmark icon", robots: PRIVATE_ROBOTS };

const ERRORS: Record<string, string> = {
  missing: "Choose an image to upload.",
  size: `That image is too large. Icons can be up to ${LINK_ICON_MAX_BYTES / 1024} KB.`,
  type: "Use a PNG, JPEG, GIF, WebP or ICO image. SVG isn't supported.",
  tech: "That tech stack is no longer available.",
  disabled: "Uploads aren't set up yet. Pick a site or tech stack logo for now.",
  storage: "Couldn't save the image. Try again in a moment.",
};

/**
 * Choose a link's icon: the site's own logo, an uploaded image, or a tech-stack logo.
 * Every choice is a plain form submit, so it works before hydration.
 */
export default async function LinkIconPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  if (!(await hasSession())) {
    return (
      <main className="card mx-auto max-w-lg space-y-3 p-6">
        <h1 className="type-headline">Custom icons need an account</h1>
        <p className="text-on-surface-variant">
          Signed out, bookmarks show their first letter. Sign in to use site logos, tech stack logos or your own image.
        </p>
        <div className="flex gap-2">
          <Link href="/login" prefetch={false} className="btn-primary">
            Sign in
          </Link>
          <Link href="/links" prefetch={false} className="btn-secondary">
            Back to bookmarks
          </Link>
        </div>
      </main>
    );
  }
  const { q: rawQ, error } = await searchParams;
  const q = rawQ?.trim().slice(0, 60) ?? "";

  const [link, stacks] = await loadWithSession(`/links/${id}/icon`, () =>
    Promise.all([
      api(`/links/${id}`, linkSchema).catch((err) => {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }),
      api("/tech-stacks?limit=100&sort=name&order=asc", techStackListSchema),
    ]),
  );
  if (!link) notFound();

  const choose = setLinkIcon.bind(null, link.id);
  const needle = q.toLowerCase();
  const techs = stacks.data
    .filter((t) => t.status === 1 && trustedTechLogo(t.logoUrl))
    .filter((t) => !needle || t.name.toLowerCase().includes(needle));
  const favicon = faviconSrc(link.url);
  const errorText = error ? ERRORS[error] : undefined;

  return (
    <main className="max-w-3xl space-y-8">
      <div className="flex items-center gap-2">
        <Link href="/links" prefetch={false} className="btn-secondary pl-2">
          <ChevronLeftIcon />
          Bookmarks
        </Link>
      </div>

      <header className="flex items-center gap-4">
        <SiteIcon link={link} size="lg" />
        <div className="min-w-0">
          <h1 className="type-headline truncate">{linkDisplayTitle(link)}</h1>
          <p className="type-mono truncate text-muted">{linkDomain(link.url)}</p>
        </div>
      </header>

      {errorText ? (
        <p role="alert" className="rounded-md bg-error-container px-4 py-3 text-on-error-container">
          {errorText}
        </p>
      ) : null}

      {/* ------------------------------------------------ site logo + upload */}
      <section aria-labelledby="own-heading" className="grid gap-4 sm:grid-cols-2">
        <h2 id="own-heading" className="sr-only">
          Site logo or your own image
        </h2>

        <form action={choose} className="card flex items-center gap-4 p-4">
          <input type="hidden" name="mode" value="auto" />
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded border border-border-subtle bg-white">
            {favicon ? (
              // eslint-disable-next-line @next/next/no-img-element -- tiny same-origin icon
              <img src={favicon} alt="" width={20} height={20} className="size-5" />
            ) : null}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Site logo</p>
            <p className="type-body-sm text-muted">The icon {linkDomain(link.url)} publishes.</p>
          </div>
          <button type="submit" className={link.icon.kind === "auto" ? "chip" : "btn-secondary"} aria-pressed={link.icon.kind === "auto"} disabled={link.icon.kind === "auto"}>
            {link.icon.kind === "auto" ? "In use" : "Use"}
          </button>
        </form>

        <form action={choose} className="card space-y-3 p-4">
          <input type="hidden" name="mode" value="upload" />
          <div>
            <label htmlFor="icon-file" className="font-medium">
              Upload an image {link.icon.kind === "upload" ? <span className="type-label text-primary">· in use</span> : null}
            </label>
            <p className="type-body-sm text-muted">PNG, JPEG, GIF, WebP or ICO, up to {LINK_ICON_MAX_BYTES / 1024} KB. Square works best.</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="icon-file"
              name="file"
              type="file"
              required
              accept="image/png,image/jpeg,image/gif,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
              className="type-body-sm min-w-0 flex-1 file:mr-3 file:rounded file:border file:border-border-subtle file:bg-surface-low file:px-3 file:py-1.5 file:text-sm file:font-medium"
            />
            <button type="submit" className="btn-primary">
              Upload
            </button>
          </div>
        </form>
      </section>

      {/* ------------------------------------------------ tech stacks */}
      <section aria-labelledby="tech-heading" className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="tech-heading" className="text-[22px] leading-7 font-bold tracking-tight">
            Tech stack logos <span className="type-mono align-middle font-medium text-muted">{techs.length}</span>
          </h2>
          <form role="search" className="relative ml-auto w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input name="q" type="search" defaultValue={q} placeholder="Filter logos" aria-label="Filter tech stack logos" className="field h-9 pl-9" />
          </form>
        </div>

        {techs.length ? (
          <form action={choose}>
            <input type="hidden" name="mode" value="tech" />
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
              {techs.map((t) => {
                const selected = link.icon.kind === "tech" && link.icon.techId === t.id;
                return (
                  <li key={t.id}>
                    <button
                      type="submit"
                      name="techId"
                      value={t.id}
                      aria-pressed={selected}
                      title={t.name}
                      className={`card-interactive flex w-full flex-col items-center gap-2 px-2 py-3 ${
                        selected ? "border-primary shadow-[0_0_0_3px_var(--focus-ring)]" : ""
                      }`}
                    >
                      <span aria-hidden="true" className="grid size-10 place-items-center rounded border border-border-subtle bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element -- logos from the owner's site (img-src) */}
                        <img src={trustedTechLogo(t.logoUrl)!} alt="" width={24} height={24} loading="lazy" decoding="async" className="size-6 object-contain" />
                      </span>
                      <span className="type-label w-full truncate text-center">{t.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </form>
        ) : (
          <p className="card px-5 py-6 text-center text-muted">
            No logos match “{q}”.{" "}
            <Link href={`/links/${link.id}/icon`} prefetch={false} className="text-primary hover:underline">
              Clear filter
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
