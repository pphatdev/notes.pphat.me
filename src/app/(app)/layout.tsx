import Link from "next/link";
import { redirect } from "next/navigation";
import { Shortcuts } from "@/components/shortcuts";
import { hasSession } from "@/lib/session";
import { signOutAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await hasSession())) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 sm:px-6">
      <Shortcuts />
      <header className="flex items-center justify-between py-5">
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/" prefetch={false} className="btn-ghost font-medium">
            Today
          </Link>
          <Link href="/notes" prefetch={false} className="btn-ghost font-medium">
            Notes
          </Link>
        </nav>
        <form action={signOutAction}>
          <button type="submit" className="btn-ghost">
            Sign out
          </button>
        </form>
      </header>
      {children}
      <footer className="mt-16 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span><kbd>t</kbd> task</span>
        <span><kbd>n</kbd> note</span>
        <span><kbd>/</kbd> search notes</span>
        <span><kbd>[</kbd> <kbd>]</kbd> prev / next day</span>
        <span><kbd>⌘/Ctrl</kbd>+<kbd>Enter</kbd> submit</span>
        <span><kbd>⌘/Ctrl</kbd>+<kbd>S</kbd> save note</span>
      </footer>
    </div>
  );
}
