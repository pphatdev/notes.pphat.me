import Link from "next/link";
import { GuestImportBanner } from "@/components/guest/guest-chrome";
import { PageTab } from "@/components/page-tab";
import { Shortcuts } from "@/components/shortcuts";
import { hasSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const SHORTCUTS: Array<[keys: string[], label: string]> = [
  [["H"], "Home"],
  [["⌘K"], "Search"],
  [["N"], "Quick note"],
  [["T"], "New task"],
  [["L"], "Add bookmark"],
  [["⌘↵"], "Save"],
  [["⌘S"], "Save note"],
];

/** Editorial handbook: one centred reading column, the menu dock in the top-right corner, a colophon with the shortcuts. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Signed out is a mode, not a dead end: pages keep data in this browser instead (lib/guest).
  const guest = !(await hasSession());

  return (
    <div className="flex min-h-dvh flex-col">
      <Shortcuts />

      <div className="relative mx-auto w-full max-w-[960px] flex-1 px-5 pt-20 pb-12 sm:px-8 sm:py-20">
        <PageTab guest={guest} />
        {guest ? (
          <p role="note" className="mb-10 border-l-2 border-primary pl-3 text-[13px] leading-5 text-on-surface-variant">
            <span className="font-medium text-on-surface">Saved in this browser only.</span> Sign in to keep your notes, tasks and bookmarks in your
            account.
          </p>
        ) : (
          <GuestImportBanner />
        )}
        {children}
      </div>

      <footer className="mx-auto w-full max-w-[1080px] px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 py-6 type-label text-muted">
          <span className="font-serif text-[14px] italic">Index, a daily handbook</span>
          <Link href="/extension" prefetch={false} className="hover:text-primary">
            New tab extension
          </Link>
          {guest ? null : (
            <Link href="/domain" prefetch={false} className="hover:text-primary">
              Your domain
            </Link>
          )}
          <span className="contents [@media(hover:none)]:hidden">
            {SHORTCUTS.map(([keys, label]) => (
              <span key={label} className="hidden items-center gap-1.5 sm:inline-flex">
                {keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
                {label}
              </span>
            ))}
          </span>
        </div>
      </footer>
    </div>
  );
}
