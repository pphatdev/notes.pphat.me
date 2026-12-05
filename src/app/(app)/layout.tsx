import { redirect } from "next/navigation";
import { Shortcuts } from "@/components/shortcuts";
import { SiteHeader } from "@/components/site-header";
import { appTimeZone } from "@/lib/config";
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
  if (!(await hasSession())) redirect("/login");
  const timeZone = await appTimeZone();
  const dateLabel = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" }).format(
    new Date(),
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <Shortcuts />
      <div className="border-b border-border-subtle bg-surface-low/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <SiteHeader dateLabel={dateLabel} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8 sm:py-12">{children}</div>

      <footer className="mx-auto hidden w-full max-w-6xl flex-wrap gap-x-5 gap-y-2 border-t border-border-subtle px-4 py-5 type-label text-muted sm:flex sm:px-8 [@media(hover:none)]:hidden">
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
