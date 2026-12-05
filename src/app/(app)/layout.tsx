import { GuestImportBanner } from "@/components/guest/guest-chrome";
import { Shortcuts } from "@/components/shortcuts";
import { InfoIcon } from "@/components/icons";
import { SiteHeader } from "@/components/site-header";
import { hasSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const SHORTCUTS: Array<[keys: string[], label: string]> = [
  [["⌘K"], "Search"],
  [["N"], "Quick note"],
  [["T"], "New task"],
  [["L"], "Add link"],
  [["⌘↵"], "Save"],
  [["⌘S"], "Save note"],
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Signed out is a mode, not a dead end: pages keep data in this browser instead (lib/guest).
  const guest = !(await hasSession());

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <div aria-hidden="true" className="grid-backdrop" />
      <Shortcuts />
      <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <SiteHeader guest={guest} />
      </div>

      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {guest ? (
          <div
            role="note"
            className="type-body-sm mx-auto mb-8 flex w-fit max-w-3xl items-center gap-2.5 rounded-full border border-border-subtle bg-surface-lowest/70 px-4 py-2 text-on-surface-variant backdrop-blur-sm"
          >
            <InfoIcon className="shrink-0 text-primary" />
            <p className="min-w-0 flex-1">
              <span className="font-medium text-on-surface">Saved in this browser only.</span>{" "}
              <span className="hidden sm:inline">Sign in to keep your notes, tasks and links in your account.</span>
            </p>
          </div>
        ) : (
          <GuestImportBanner />
        )}
        {children}
      </div>

      <footer className="mx-auto hidden w-full max-w-5xl flex-wrap justify-center gap-x-5 gap-y-2 border-t border-border-subtle px-4 py-5 type-label text-muted sm:flex sm:px-6 [@media(hover:none)]:hidden">
        {SHORTCUTS.map(([keys, label]) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            {keys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
            {label}
          </span>
        ))}
      </footer>
    </div>
  );
}
