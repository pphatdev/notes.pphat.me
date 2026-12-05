import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import { FOLDER_COLORS, FOLDER_STYLES, type FolderColor, folderStyle } from "@/lib/folders";
import type { Link as SavedLink } from "@/lib/schemas";
import { AddLinkForm } from "../add-link-form";
import { CheckIcon, ChevronRightIcon, FolderIcon, FolderOpenIcon, PaletteIcon, PinIcon, SearchIcon } from "../icons";
import { LinkRow } from "../link-row";
import { LinkTreeControls } from "../link-tree-controls";
import { GradientTitle } from "../gradient-title";

const UNCATEGORISED = "Uncategorized";
const TREE_ID = "link-tree";
const SWATCHES: { key: FolderColor | null; label: string }[] = [
  { key: null, label: "Default" },
  ...FOLDER_COLORS.map((key) => ({ key, label: FOLDER_STYLES[key].label })),
];

interface Folder {
  name: string;
  links: SavedLink[];
  pinned: number;
  color: FolderColor | null;
}

/** Category folders, A–Z, with uncategorised links last. Links keep their order (pinned, then newest). */
function toFolders(links: SavedLink[], colors: Map<string, FolderColor | null>): Folder[] {
  const byName = new Map<string, SavedLink[]>();
  for (const link of links) {
    const name = link.category.trim() || UNCATEGORISED;
    byName.set(name, [...(byName.get(name) ?? []), link]);
  }
  return [...byName.entries()]
    .sort(([a], [b]) => (a === UNCATEGORISED ? 1 : b === UNCATEGORISED ? -1 : a.localeCompare(b, undefined, { sensitivity: "base" })))
    .map(([name, items]) => ({ name, links: items, pinned: items.filter((l) => l.pinned).length, color: colors.get(name) ?? null }));
}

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
  categories: { name: string; count: number; color: FolderColor | null }[];
  q: string;
  category?: string;
  focus?: string;
  timeZone: string;
  actions: AppActions;
  guest: boolean;
}) {
  const folders = toFolders(links, new Map(categories.map((c) => [c.name, c.color])));
  const forceOpen = Boolean(q || category);

  return (
    <main className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="type-mono mb-1 text-muted">
          {total} {total === 1 ? "link" : "links"} · {folders.length} {folders.length === 1 ? "folder" : "folders"}
        </p>
        <h1 className="type-display">
          <GradientTitle text="Quick links" />
        </h1>
      </div>

      <AddLinkForm categories={categories.map((c) => c.name)} autoFocus={focus === "link"} addLink={actions.addLink} />

      <div className="flex flex-wrap items-center gap-3">
        <form role="search" action="/links" className="relative w-full sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input name="q" type="search" defaultValue={q} placeholder="Filter links" aria-label="Filter links" className="field h-9 pl-9" />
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
        <div id={TREE_ID} aria-label="Links by category" className="card">
          {folders.map((folder) => {
            const style = folderStyle(folder.color);
            const canColor = folder.name !== UNCATEGORISED;
            return (
              // The colour picker sits beside the folder, not inside it: a collapsed <details>
              // hides everything but its summary, and controls inside a summary toggle it.
              <div
                key={folder.name}
                className="group/row relative border-b border-border-subtle last:border-b-0 [&:first-child>details>summary]:rounded-t-[19px] [&:last-child>details:not([open])>summary]:rounded-b-[19px]"
              >
                <details data-folder={folder.name} open={category ? category === folder.name : Boolean(q)} className="group/folder">
                  <summary
                    className={`flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 select-none transition-colors duration-120 ease-out hover:bg-surface-low [&::-webkit-details-marker]:hidden ${canColor ? "pr-14" : ""}`}
                  >
                    <ChevronRightIcon className="size-3.5 shrink-0 text-muted transition-transform duration-120 ease-out group-open/folder:rotate-90" />
                    <FolderIcon className={`shrink-0 ${style.icon} group-open/folder:hidden`} />
                    <FolderOpenIcon className={`hidden shrink-0 ${style.icon} group-open/folder:block`} />
                    <span className="truncate font-medium">{folder.name}</span>
                    <span className="type-mono text-muted">{folder.links.length}</span>
                    {folder.pinned ? (
                      <span className="ml-auto inline-flex items-center gap-1 text-accent" title={`${folder.pinned} pinned`}>
                        <PinIcon className="size-3.5" />
                        <span className="type-mono">{folder.pinned}</span>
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
                              className="grid size-8 place-items-center rounded-full transition-colors duration-120 ease-out hover:bg-surface-low"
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
              No matching links.{" "}
              <Link href="/links" prefetch={false} className="text-primary hover:underline">
                Clear filter
              </Link>{" "}
              or add one above.
            </>
          ) : (
            <>No quick links yet. Paste one above and press Enter.</>
          )}
        </div>
      )}
    </main>
  );
}
