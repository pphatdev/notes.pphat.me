---
name: notes-design
description: Design system and UI rules for notes.pphat.me ("Index, a daily handbook"). Use before designing, redesigning, restyling or adding any page, section, component, button, form, empty state, icon or copy in this project — e.g. "redesign this page", "make it a button", "add a form here", "show X in the footer", screenshots of the UI with a change request, or any edit to src/components, src/app/**/page.tsx or src/app/globals.css.
---

# notes.pphat.me design system

**Editorial handbook**: a printed field guide on screen. Warm paper neutrals, Newsreader serif headings
with one italic accent word, Poppins body, mono for numbers, dates and key hints, hairline rules, small
radii. The deep teal primary comes from pphat.me. Calm, quiet, dense, and usable from the keyboard.

The source of truth is [src/app/globals.css](../../../src/app/globals.css). Read it before inventing a
style. Reuse a utility or component below before writing new class strings.

## Tokens (use these, never raw colours)

Every colour is a CSS variable with a Tailwind alias (`bg-surface-low`, `text-muted`,
`border-border-subtle` and so on), switched by `prefers-color-scheme`. Every change must look right in
light **and** dark.

| Role | Tokens |
|---|---|
| Page and cards | `background` / `surface` → `surface-lowest` (cards, inputs) → `surface-low` → `surface-container` → `surface-high` → `surface-highest` |
| Text | `on-surface` (body), `on-surface-variant` (secondary), `muted` (hints, counts, placeholders) |
| Lines | `border-subtle` (default hairline), `border-strong` (hover, dashed empty states) |
| Brand | `primary` / `on-primary` (actions, accent word, focus), `accent` (pins) |
| Meaning | `error` (destructive), `secondary` amber (overdue only), `tertiary` cyan (category tags) |
| Focus | `--focus-ring` is a 3–4px ring: `shadow-[0_0_0_3px_var(--focus-ring)]` |

- **Radii:** `rounded-sm` 4px for kbd and tags, `rounded` 6px for controls, `rounded-md` 8px for cards,
  `rounded-lg` 12px for large tiles. Use `rounded-full` only where the shape means something: checkboxes,
  swatches, and the home hero search pill.
- **Motion:** 120ms ease-out for hover colour, 200ms for layout. Use `transition-colors duration-120 ease-out`.
  Reduced motion is handled globally.
- **Folder colours** come from `FOLDER_STYLES` in `src/lib/folders.ts`. Never pick ad-hoc hues for folders.

## Type

| Utility | Use |
|---|---|
| `type-display` | Page `h1` (serif, 36→46px). The home hero is `sm:text-[56px] sm:leading-[60px]`. |
| `type-headline` | Section `h2` (serif 26px) |
| `<GradientTitle text="…" />` | Headings: the **last word** becomes the italic primary accent. Use it for every h1. |
| `type-title` | Card titles (16px, semibold) |
| `type-label` | Buttons, nav and meta text (12px, medium) |
| `type-body-sm` | Hints and secondary paragraphs (13px) |
| `type-mono`, `eyebrow`, `count-badge` | Dates, counts and group labels (mono, tabular numbers; `eyebrow` is uppercase and tracked) |

Body text is 14/22. Use sentence case everywhere. No exclamation marks.

## Surfaces and controls (globals.css utilities)

- `card` is the default container; `card-interactive` is a clickable card with a primary ring on hover.
- `field` is a bordered input with a primary focus ring. Use `field-bare` for an input inside a card that
  draws its own `focus-within` ring (see `AddLinkForm`).
- `btn-primary` is the one main action in a view. `btn-secondary` is the outlined secondary action.
  `btn-icon` is a 32px ghost icon button and needs an `aria-label`.
- **Compact outlined button** (footer, section actions, menu): `MENU_BUTTON` in
  [src/components/app-menu.tsx](../../../src/components/app-menu.tsx). It is `h-8`, `rounded-sm`,
  `border-border-subtle`, `type-label`, and on hover gets `border-border-strong`, `bg-surface-low` and
  `text-on-surface`. Import it; don't copy the string.
- `chip` and `tag` are filters and labels. Folder tabs on home use the quiet `tab()` style in `home-view.tsx`.
- `icon-tile` is the tinted square behind section and empty-state icons.
- `<EmptyState icon title hint action />` is an empty section: a dashed outline, not a filled card.
- `<kbd>` is a key hint, styled globally. Hide hints on touch with `[@media(hover:none)]:hidden`.

## Components to reuse

- `SectionHeading` takes `id`, `title`, `count`, `countLabel`, an `action` slot (a small button beside the
  title, e.g. **+ Add**) and `children` (right side: tabs or links).
- `Searchbar` takes `target="google" | "notes"`. Home uses `google` (a pill: Enter searches Google, with a
  **Notes** button); the search page uses `notes`.
- `AddLinkForm` (with `defaultCategory`), `NoteCapture`, `TaskItem`, `QuickLinkCard`, `LinkRow`, `NoteCard`.
- **Blueprint hero** ([src/components/blueprint.tsx](../../../src/components/blueprint.tsx), after
  registry.pphat.me): `BlueprintBackdrop` is a hairline grid, plus marks and a coordinate ruler fading out
  at the edges. `Corners tone="primary"` frames a panel in corner brackets. Mono status strips
  (`■ QUERY → GOOGLE`, `INDEX://SEARCH`) and a `//` eyebrow complete it. It is used on the home hero
  only; keep the backdrop free of icons.
- `AppMenu` lives in the footer colophon of `src/app/(app)/layout.tsx`, next to the Go / Create / Save
  shortcut buttons.
- Icons are 16px, stroke 1.5, `currentColor`, `aria-hidden`, in
  [src/components/icons.tsx](../../../src/components/icons.tsx). Add new ones there in the same style;
  don't add an icon library. Size them with `size-3.5` or `size-4`.

## Layout

- One centred column: `max-w-[960px]` with `px-5 sm:px-8`. Narrower views use `max-w-3xl` or `max-w-4xl`
  on `<main>`.
- Section rhythm: home sections are `space-y-16`; inside a section, `space-y-4` with the heading first.
- Bookmark grid: `grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4`. Phones get one column; design phone width first.
- The footer colophon sits under a hairline `border-t`: name and menu on the left, shortcut groups on the
  right, which are hidden below `sm` and on touch.

## Behaviour rules that shape the design

- **State lives in the URL, through plain links** (`?focus=link`, `?lc=Folder`, `#links-heading`). Toggles
  such as "Add → form in place → Close" are `<Link>`s, so they work before hydration and on back/forward.
  Prefer this to `useState` for open/closed UI.
- **Forms are plain GET or server-action forms** that work without JS. With two outcomes, use a second
  submit button with `formAction`. The first submit button in the DOM is what Enter does; add an
  `sr-only` one if needed.
- **Guest parity:** every view renders signed in and signed out (`guest` prop, `src/lib/guest`). Data
  comes from localStorage there, so check both modes.
- `<Link prefetch={false}>` always (see AGENTS.md).
- **Keyboard:** single-key shortcuts (`H N T L /`, ⌘K) focus elements by id (`quick-note`, `quick-task`,
  `quick-link`, `search`) in `src/components/shortcuts.tsx`. Keep those ids when restyling. Use
  `autoFocus` only where a `?focus=` asked for it, or on the home search when none did.
- **CSP** (`security-headers.mjs`): images only from `'self'`, `data:`, `pphat.me` and
  `raw.githubusercontent.com`; forms only to `'self'` and `https://www.google.com`. Anything that loads or
  submits elsewhere needs a CSP change plus a test in `test/web-search.test.ts` style.

## Accessibility checklist

- Icon-only controls get `aria-label`. Compact text buttons with icons put extra context in an `sr-only`
  span ("Add *a bookmark*").
- Toggles: `aria-expanded`, plus `aria-controls` pointing at the revealed region's `id`.
- Navigation groups get `<nav aria-label>`. Lists of key hints use `<dl>`/`<dt>`/`<dd>`.
- Never remove the `:focus-visible` outline. Text on `primary` uses `on-primary`.
- Hover-only affordances need a non-hover fallback (`[@media(hover:none)]`).

## Workflow

1. Read the component and `globals.css` first, and match the existing utilities.
2. Make the change in light and dark, signed in and guest, at phone and desktop widths.
3. Check it in the browser. The user usually runs `next dev` on **port 3001**: use it and never restart it.
   A signed-in browser holds **real data**, so open and close UI but don't create or delete records to test.
4. Run `pnpm check` and `pnpm build` (the full OpenNext build, the same one Workers Builds runs).
5. When the home page changes noticeably, offer to refresh `public/og.png` (1200×630) and
   `docs/cover-{dark,light}.png` (1440×880) from a screenshot.
