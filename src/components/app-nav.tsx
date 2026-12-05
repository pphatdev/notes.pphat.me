"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Today", match: (p: string) => p === "/" },
  { href: "/notes", label: "Quick notes", match: (p: string) => p.startsWith("/notes") },
];

/** Section switcher as pill chips; the active one is filled crimson. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections" className="flex items-center gap-2">
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch={false}
          aria-current={item.match(pathname) ? "page" : undefined}
          className="chip"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
