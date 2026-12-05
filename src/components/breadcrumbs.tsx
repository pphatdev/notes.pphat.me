"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type Crumb = { label: string; href?: string };

/** Where you are: Links / Dev tools. */
function crumbsFor(pathname: string, category: string | null): Crumb[] {
  const parts = pathname.split("/").filter(Boolean);
  const section = parts[0];
  if (!section) return [{ label: "Home" }];
  if (section === "today") return [{ label: "Today" }];
  if (section === "search") return [{ label: "Search" }];
  if (section === "notes") return parts[1] ? [{ label: "Notes", href: "/notes" }, { label: "Note" }] : [{ label: "Notes" }];
  if (section === "links") {
    if (parts[2] === "icon") return [{ label: "Links", href: "/links" }, { label: "Icon" }];
    return category ? [{ label: "Links", href: "/links" }, { label: category }] : [{ label: "Links" }];
  }
  return [];
}

/** Running head in the masthead: "Home / Links / Dev", serif italic, the current page last. */
export function Breadcrumbs() {
  const pathname = usePathname();
  const category = useSearchParams().get("category");
  const crumbs: Crumb[] = pathname === "/" ? [{ label: "Home" }] : [{ label: "Home", href: "/" }, ...crumbsFor(pathname, category)];

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-baseline gap-1.5 font-serif text-[17px] text-muted italic">
        {crumbs.map((c, i) => (
          <li key={`${i}-${c.label}`} className="flex min-w-0 items-baseline gap-1.5">
            {i > 0 ? <span aria-hidden="true">/</span> : null}
            {c.href ? (
              <Link href={c.href} prefetch={false} className="hover:text-on-surface">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-on-surface">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
