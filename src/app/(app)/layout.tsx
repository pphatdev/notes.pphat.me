import Link from "next/link";
import { GuestImportBanner } from "@/components/guest/guest-chrome";
import { AppMenu, MENU_BUTTON } from "@/components/app-menu";
import { Shortcuts } from "@/components/shortcuts";
import { hasSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Shortcuts with an `href` are also buttons; the Save ones only work inside a form. */
const SHORTCUTS: Array<{ group: string; keys: Array<{ key: string; label: string; href?: string }> }> = [
  {
    group: "Go",
    keys: [
      { key: "H", label: "Home", href: "/" },
      { key: "⌘K", label: "Search", href: "/?focus=search" },
    ],
  },
  {
    group: "Create",
    keys: [
      { key: "N", label: "Quick note", href: "/?focus=note" },
      { key: "T", label: "New task", href: "/?focus=task" },
      { key: "L", label: "Bookmark", href: "/links?focus=link" },
    ],
  },
  {
    group: "Save",
    keys: [
      { key: "⌘↵", label: "Save" },
      { key: "⌘S", label: "Save note" },
    ],
  },
];


/** Editorial handbook: one centred reading column, then a colophon with the menu and the shortcuts. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Signed out is a mode, not a dead end: pages keep data in this browser instead (lib/guest).
  const guest = !(await hasSession());

  return (
    <div className="flex min-h-dvh flex-col">
      <Shortcuts />

      <div className="relative mx-auto w-full max-w-[960px] flex-1 px-5 pt-12 pb-12 sm:px-8 sm:py-20">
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

      {/* Colophon: the handbook's name and links on the left, its keyboard shortcuts on the right. */}
      <footer className="mx-auto w-full max-w-[960px] px-5 sm:px-8">
        <div className="flex flex-col gap-6 border-t border-border-subtle py-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <p className="px-1 font-serif text-[15px] text-on-surface-variant italic">Index, a daily handbook</p>
            <AppMenu guest={guest} />
          </div>

          <dl aria-label="Keyboard shortcuts" className="hidden gap-x-6 gap-y-4 sm:grid sm:grid-cols-3 [@media(hover:none)]:hidden">
            {SHORTCUTS.map(({ group, keys }) => (
              <div key={group} className="space-y-1.5">
                <dt className="type-mono px-1 text-[11px] tracking-wider text-muted uppercase">{group}</dt>
                {keys.map(({ key, label, href }) => (
                  <dd key={label}>
                    {href ? (
                      <Link href={href} prefetch={false} className={`${MENU_BUTTON} w-full`}>
                        <kbd className="min-w-7">{key}</kbd>
                        {label}
                      </Link>
                    ) : (
                      <span className="inline-flex h-8 items-center gap-2 px-2.5 type-label text-muted">
                        <kbd className="min-w-7">{key}</kbd>
                        {label}
                      </span>
                    )}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </footer>
    </div>
  );
}
