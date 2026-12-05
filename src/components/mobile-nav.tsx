"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, MenuIcon } from "./icons";
import { SiteSidebar, type SidebarFolder } from "./site-nav";

/** Below lg the sidebar is a drawer behind a menu button; it closes when the page changes. */
export function MobileNav({
  guest,
  folders,
}: {
  guest: boolean;
  folders: SidebarFolder[] | null;
}) {
  const location = `${usePathname()}?${useSearchParams()}`;
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === location;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenAt(location)}
        className="btn-icon -ml-1.5 size-9 lg:hidden"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-nav"
      >
        <MenuIcon />
      </button>
      {/* Portal: the top bar's backdrop-filter would otherwise contain this fixed overlay. */}
      {open
        ? createPortal(
            <div className="fixed inset-0 z-50 lg:hidden" id="mobile-nav">
              <button
                type="button"
                aria-label="Close menu"
                className="absolute inset-0 bg-black/40"
                onClick={() => setOpenAt(null)}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                className="enter absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-border-subtle bg-background"
              >
                <button
                  type="button"
                  onClick={() => setOpenAt(null)}
                  className="btn-icon absolute top-2.5 right-2 size-9"
                  aria-label="Close menu"
                >
                  <CloseIcon />
                </button>
                <SiteSidebar guest={guest} folders={folders} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
