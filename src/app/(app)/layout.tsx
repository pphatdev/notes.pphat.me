import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppNav } from "@/components/app-nav";
import { HeaderSearch } from "@/components/header-search";
import { SignOutIcon } from "@/components/icons";
import { Shortcuts } from "@/components/shortcuts";
import { hasSession } from "@/lib/session";
import { signOutAction } from "./actions";

export const dynamic = "force-dynamic";

const SHORTCUTS: Array<[keys: string[], label: string]> = [
  [["T"], "New task"],
  [["N"], "Quick note"],
  [["⌘K"], "Search"],
  [["["], "Previous day"],
  [["]"], "Next day"],
  [["⌘↵"], "Submit"],
  [["⌘S"], "Save note"],
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await hasSession())) redirect("/login");

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-8">
      <Shortcuts />
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border-subtle py-4">
        <Link href="/" prefetch={false} className="font-serif text-[22px] leading-7 tracking-[-0.2px]">
          Daily notes
        </Link>
        <AppNav />
        <div className="order-last w-full sm:order-none sm:ml-auto sm:w-72">
          <Suspense fallback={<div className="field h-10" />}>
            <HeaderSearch />
          </Suspense>
        </div>
        <form action={signOutAction} className="ml-auto sm:ml-0">
          <button type="submit" className="btn-icon" aria-label="Sign out" title="Sign out">
            <SignOutIcon />
          </button>
        </form>
      </header>

      <div className="flex-1 py-8 sm:py-12">{children}</div>

      <footer className="hidden flex-wrap gap-x-5 sm:flex [@media(hover:none)]:hidden gap-y-2 border-t border-border-subtle py-5 type-label text-muted">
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
