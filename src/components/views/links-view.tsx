import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import { FOLDER_COLORS, FOLDER_STYLES, type FolderColor, folderMeta, folderStyle, toFolders, UNCATEGORISED } from "@/lib/folders";
import type { Link as SavedLink } from "@/lib/schemas";
import { AddLinkForm } from "../add-link-form";
import { CheckIcon, ChevronRightIcon, FolderIcon, FolderOpenIcon, PaletteIcon, PinIcon, SearchIcon } from "../icons";
import { LinkRow } from "../link-row";
import { LinkTreeControls } from "../link-tree-controls";
import { GradientTitle } from "../gradient-title";

const TREE_ID = "link-tree";
const SWATCHES: { key: FolderColor | null; label: string }[] = [
  { key: null, label: "Default" },
  ...FOLDER_COLORS.map((key) => ({ key, label: FOLDER_STYLES[key].label })),
];

/** Quick links as a collapsible folder tree, with add, filter and per-folder colours. */
export function LinksView({
  links,
  total,
  categories,
  q,
  category,
  focus,
  timeZone,
  actions,
  guest,
}: {
  links: SavedLink[];
  total: number;
  categories: { name: string; count: number; color: FolderColor | null; pinned?: boolean }[];
  q: string;
  category?: string;
  focus?: string;
  timeZone: string;
  actions: AppActions;
  guest: boolean;
}) {
  const folders = toFolders(links, folderMeta(categories));
  const forceOpen = Boolean(q || category);

  return (
    <main className="max-w-4xl space-y-6">
      <div>
        <p className="type-mono mb-1 text-muted">
          {total} {total === 1 ? "bookmark" : "bookmarks"} · {folders.length} {folders.length === 1 ? "folder" : "folders"}
        </p>
        <h1 className="type-display">
          <GradientTitle text="Bookmarks" />
        </h1>
      </div>

      <AddLinkForm categories={categories.map((c) => c.name)} autoFocus={focus === "link"} addLink={actions.addLink} />

      <div className="flex flex-wrap items-center gap-3">
        <form role="search" action="/links" className="relative w-full sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input name="q" type="search" defaultValue={q} placeholder="Filter bookmarks" aria-label="Filter bookmarks" className="field h-9 pl-9" />
        </form>
        {q ? (
          <Link href="/links" prefetch={false} className="type-label text-primary hover:underline">
            Clear filter
          </Link>
        ) : null}
        <div className="sm:ml-auto">
          <LinkTreeControls treeId={TREE_ID} forceOpen={forceOpen} showButtons={folders.length > 1} />
        </div>
      </div>

      {folders.length ? (
        <div id={TREE_ID} aria-label="Bookmarks by folder" className="card">
          {folders.map((folder) => {
            const style = folderStyle(folder.color);
            const canColor = folder.name !== UNCATEGORISED;
            return (
              // The colour picker sits beside the folder, not inside it: a collapsed <details>
              // hides everything but its summary, and controls inside a summary toggle it.
              <div
                key={folder.name}
                className="group/row relative border-b border-border-subtle last:border-b-0 [&:first-child>details>summary]:rounded-t-[7px] [&:last-child>details:not([open])>summary]:rounded-b-[7px]"
              >
                <details data-folder={folder.name} open={category ? category === folder.name : Boolean(q)} className="group/folder">
                  <summary
                    className={`flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 select-none transition-colors duration-120 ease-out hover:bg-surface-low [&::-webkit-details-marker]:hidden ${canColor ? "pr-24" : ""}`}
                  >
                    <ChevronRightIcon className="size-3.5 shrink-0 text-muted transition-transform duration-120 ease-out group-open/folder:rotate-90" />
                    <FolderIcon className={`shrink-0 ${style.icon} group-open/folder:hidden`} />
                    <FolderOpenIcon className={`hidden shrink-0 ${style.icon} group-open/folder:block`} />
                    <span className="truncate font-medium">{folder.name}</span>
                    <span className="type-mono text-muted">{folder.links.length}</span>
                    {folder.pinnedLinks ? (
                      <span className="ml-auto inline-flex items-center gap-1 text-muted" title={`${folder.pinnedLinks} pinned ${folder.pinnedLinks === 1 ? "bookmark" : "bookmarks"}`}>
                        <PinIcon className="size-3.5" />
                        <span className="type-mono">{folder.pinnedLinks}</span>
                      </span>
                    ) : null}
                  </summary>
                  <ul className={`relative ml-[29px] border-l pb-2 ${style.line}`}>
                    {folder.links.map((link) => (
                      <LinkRow key={link.id} link={link} timeZone={timeZone} showCategory={false} actions={actions} guest={guest} />
                    ))}
                  </ul>
                </details>

                {canColor ? (
                  <form action={actions.setFolderPinned.bind(null, folder.name, !folder.pinned)} className="absolute top-2 right-12">
                    <button
                      type="submit"
                      aria-pressed={folder.pinned}
                      aria-label={folder.pinned ? `Unpin folder ${folder.name}` : `Pin folder ${folder.name}`}
                      title={folder.pinned ? "Unpin folder" : "Pin folder (listed first)"}
                      className={`btn-icon size-8 transition-opacity duration-120 ease-out focus-visible:opacity-100 ${
                        folder.pinned ? "text-accent" : "group-hover/row:opacity-100 [@media(hover:hover)]:opacity-0"
                      }`}
                    >
                      <PinIcon />
                    </button>
                  </form>
                ) : null}

                {canColor ? (
                  <details data-picker className="group/picker absolute top-2 right-3 open:z-30">
                    <summary
                      className={`btn-icon size-8 cursor-pointer list-none transition-opacity duration-120 ease-out group-hover/row:opacity-100 group-open/picker:bg-surface-low group-open/picker:opacity-100 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [&::-webkit-details-marker]:hidden ${style.icon}`}
                      aria-label={`Folder colour for ${folder.name}`}
                      title="Folder colour"
                    >
                      <PaletteIcon />
                    </summary>
                    <form
                      action={actions.setFolderColor.bind(null, folder.name)}
                      className="card enter absolute top-full right-0 mt-1 w-max p-2 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)]"
                    >
                      <p className="type-label px-1.5 pt-0.5 pb-1.5 text-muted">Folder colour</p>
                      <div className="grid grid-cols-5 gap-0.5">
                        {SWATCHES.map(({ key, label }) => {
                          const selected = folder.color === key;
                          return (
                            <button
                              key={key ?? "default"}
                              type="submit"
                              name="color"
                              value={key ?? ""}
                              aria-label={label}
                              aria-pressed={selected}
                              title={label}
                              className="grid size-8 place-items-center rounded transition-colors duration-120 ease-out hover:bg-surface-low"
                            >
                              <span
                                aria-hidden="true"
                                className={`grid size-5 place-items-center rounded-full ${
                                  key ? `${FOLDER_STYLES[key].swatch} text-white` : "border-2 border-tertiary text-tertiary"
                                }`}
                              >
                                {selected ? <CheckIcon className="size-3" /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </form>
                  </details>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card px-6 py-12 text-center text-muted">
          {q ? (
            <>
              No matching bookmarks.{" "}
              <Link href="/links" prefetch={false} className="text-primary hover:underline">
                Clear filter
              </Link>{" "}
              or add one above.
            </>
          ) : (
            <>No bookmarks yet. Paste a link above and press Enter.</>
          )}
        </div>
      )}
    </main>
  );
}
