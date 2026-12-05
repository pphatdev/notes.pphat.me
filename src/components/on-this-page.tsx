"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Heading = { id: string; text: string };

/** Section headings (`main h2[id]`) of the current page. Signed-out pages render after mount, so it re-reads on DOM changes. */
function readHeadings(): Heading[] {
  return Array.from(document.querySelectorAll<HTMLHeadingElement>("main h2[id]")).map((h) => ({
    id: h.id,
    text: (h.dataset.tocTitle ?? h.textContent ?? "").trim(),
  }));
}

const same = (a: Heading[], b: Heading[]) => a.length === b.length && a.every((h, i) => h.id === b[i]?.id && h.text === b[i]?.text);

/** Handbook "On this page" list with the section in view highlighted. Hidden when a page has fewer than two sections. */
export function OnThisPage() {
  const pathname = usePathname();
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const root = document.querySelector("main")?.parentElement;
    if (!root) return;
    const update = () => setHeadings((prev) => {
      const next = readHeadings();
      return same(prev, next) ? prev : next;
    });
    update();
    const mo = new MutationObserver(update);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (headings.length < 2) return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        const first = headings.find((h) => visible.get(h.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-72px 0px -55% 0px" },
    );
    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;
  const current = active ?? headings[0]?.id;

  return (
    <nav aria-label="On this page" className="text-[13px]">
      <p className="mb-3 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">On this page</p>
      <ul className="space-y-0.5 border-l border-border-subtle">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={h.id === current ? "location" : undefined}
              className="-ml-px block border-l border-transparent py-1 pl-3 text-on-surface-variant transition-colors duration-120 ease-out hover:text-on-surface aria-[current=location]:border-primary aria-[current=location]:font-medium aria-[current=location]:text-primary"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
