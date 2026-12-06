<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo/logo-dark.png">
  <img alt="" src="public/logo/logo-light.png" width="72" height="72">
</picture>

# notes.pphat.me

A keyboard-first home for your bookmarks, today's tasks and quick notes.

[**Open the app**](https://notes.pphat.me) · [API](https://github.com/pphatdev/api.pphat.me) · [Portfolio](https://pphat.me)

</div>

<a href="https://notes.pphat.me">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.png">
    <img alt="notes.pphat.me home: search, bookmarks with folder tabs, today's tasks and quick notes" src="docs/cover-light.png">
  </picture>
</a>

## Highlights

- **No account needed.** Everything works signed out and is saved in your browser. Sign in later and
  import it into your account in one click.
- **Sign in with email or GitHub.** Signed in, your data lives in
  [api.pphat.me](https://github.com/pphatdev/api.pphat.me) and follows you across devices.
- **Bookmarks that look like a new-tab page**: site logos, folders with colours, pinned bookmarks and
  pinned folders, and folder tabs on the home page.
- **Keyboard first**: every main action has a single-key shortcut.
- **Works before JavaScript loads**: every change is a plain form posting to a server action.

## Pages

| Route | What's there |
| --- | --- |
| `/` | Search, a bookmarks grid with folder tabs, today's tasks, quick note capture and recent notes |
| `/links` | Bookmarks by folder: add, edit, pin, colour folders, pin folders to list them first |
| `/links/[id]/icon` | A bookmark's icon: the site's logo, an uploaded image or a tech-stack logo |
| `/today` | Tasks for any day, open tasks carried over from earlier days, an inbox of undated tasks |
| `/notes` | Markdown notes: pin, search and edit |
| `/search` | Search across notes and bookmarks, including domains and `#tags` |
| `/extension` | Download and install steps for the new tab extension |
| `/domain` | Use the app on a domain of your own (signed in) |

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `H` | Go home |
| `/` or `⌘K` | Search |
| `N` | New quick note |
| `T` | New task for today |
| `L` | Add a bookmark |
| `[` `]` | Previous / next day on `/today` |
| `⌘↵` | Submit the form you're typing in |
| `⌘S` | Save the open note |

Use `Ctrl` instead of `⌘` on Windows and Linux. Single-key shortcuts are ignored while you're typing.

## New tab extension

[`extension/`](extension) is a small Manifest V3 extension (Chrome, Edge, Brave and Firefox 115+) that opens
the app in every new tab, like daily.dev.

- **No browser store needed.** Every deploy builds the zip (`pnpm ext:zip`) and the app serves it from
  [notes.pphat.me/extension](https://notes.pphat.me/extension), with install steps.
- **Chrome, Edge, Brave**: unzip it, open `chrome://extensions`, turn on **Developer mode**, click
  **Load unpacked** and pick the folder (or the `extension/` folder in this repo).
- **Firefox**: **Load Temporary Add-on** in `about:debugging#/runtime/this-firefox` (gone after a restart).
  Regular Firefox only keeps signed add-ons; Developer Edition and Nightly can keep it unsigned.
- **Point it elsewhere**: the extension's options take any https address, or `http://localhost:3001` while
  developing.

The new tab opens the site itself rather than framing it, so sign-in and cookies work as usual and the app
keeps refusing to be framed (`frame-ancestors 'none'`). The trade-off: the address bar shows the URL.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, server actions) and React 19
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) through [OpenNext](https://opennext.js.org/cloudflare)
- [Tailwind CSS v4](https://tailwindcss.com), with Newsreader for headings
- [Zod](https://zod.dev) to validate every API response and form
- [Vitest](https://vitest.dev) for unit tests

## How it works

```
browser ──(same-origin forms / server actions)──▶ notes worker (Next + OpenNext)
                                                    │  httpOnly cookies: notes_at (access), notes_rt (refresh)
                                                    └─(service binding API → blog-api; API_URL in dev)──▶ api.pphat.me
```

- **The browser never sees the API or the tokens.** Every API call is made server-side.
- **Refresh tokens rotate, and a reused one revokes the whole session.** So refreshing happens in one place
  only: server components redirect to `/auth/refresh` when the access cookie is missing, and server actions
  refresh inline (Next runs a client's actions one at a time). Links use `prefetch={false}` for the same
  reason. See [`src/lib/session.ts`](src/lib/session.ts).
- **GitHub sign-in**: `/auth/github` sets a short-lived pending cookie and starts the API's OAuth flow. The
  API returns to `/auth/callback` with tokens in the URL fragment, and that page posts them to
  `/auth/session`, which checks the origin and the pending cookie before storing them.
- **Signed out**, pages render the same views from `localStorage` (see [`src/lib/guest/`](src/lib/guest)),
  so there is no auth middleware. OpenNext can't run Next 16's Node `proxy.ts` anyway.
- **Site icons** come from `/favicons/[host]`, a same-origin route that always answers with an image.

## Project structure

```
src/
├── app/
│   ├── (app)/            # pages + server actions (signed in or guest)
│   ├── auth/             # GitHub sign-in, session, refresh, sign-out routes
│   ├── favicons/[host]/  # same-origin site icons
│   └── login/            # sign-in page
├── components/
│   ├── views/            # one view per page, shared by signed-in and guest pages
│   └── guest/            # guest-mode wrappers and the import banner
└── lib/
    ├── guest/            # localStorage data, actions and import batching
    ├── api.ts            # typed API client
    ├── session.ts        # tokens, refresh, sign-in
    └── schemas.ts        # Zod schemas for API data
extension/                # new tab browser extension (Manifest V3)
test/                     # Vitest unit tests
docs/                     # README images
```

## Getting started

You need Node.js and pnpm (its version is pinned by `packageManager` in `package.json`). For signed-in features, run [api.pphat.me](https://github.com/pphatdev/api.pphat.me)
locally too.

```sh
pnpm install
cp .dev.vars.example .dev.vars
# optional, in ../api.pphat.me: npm run migrate:local && npm run dev
pnpm dev    # http://localhost:3001
```

The app works signed out straight away. To sign in, use an account in the API's local database
(`node scripts/create-admin.js` in the API repo), or GitHub if the API has OAuth set up.

### Configuration

| Name | Where | Purpose |
| --- | --- | --- |
| `API_URL` | `.dev.vars`, `wrangler.jsonc` | API base URL. Used by `next dev`; production calls go through the `API` binding |
| `APP_TIMEZONE` | `.dev.vars`, `wrangler.jsonc` | Time zone that decides what "today" is |
| `API` | `wrangler.jsonc` service binding | Private hop to the API worker (`blog-api`) |
| `WORKER_SELF_REFERENCE` | `wrangler.jsonc` service binding | Used by OpenNext's cache |
| `HANDOFF_SECRET` | secret, `.dev.vars` | Seals the GitHub sign-in handed back to a user's own domain (32+ characters) |

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Next dev server on port 3001 |
| `pnpm check` | Typecheck, lint and unit tests |
| `pnpm preview` | OpenNext build, run locally in workerd |
| `pnpm run deploy` | Build and deploy the worker |
| `pnpm cf-typegen` | Regenerate binding types after changing `wrangler.jsonc` |
| `pnpm ext:zip` | Pack the new tab extension into `public/downloads/` (also runs on preview and deploy) |

## Deploying

1. Deploy the API first: apply its migrations to production, then deploy it.
2. Run `pnpm run deploy` here. The `API` service binding expects the API worker to be named `blog-api`.
3. For GitHub sign-in, the API's `AUTH_REDIRECT_ALLOWLIST` must include `https://notes.pphat.me/auth/callback`.

## Custom domains

Everyone uses notes.pphat.me. A signed-in user can add one domain of their own on `/domain`
(e.g. `notes.example.com`) and CNAME it to `custom.notes.pphat.me`. The API registers it as a Cloudflare for
SaaS custom hostname, which verifies it and issues the certificate, and adds a Workers route for that hostname
to this worker.

- On a custom domain only its owner can sign in. Anyone else is signed straight back out.
- GitHub sign-in there runs on notes.pphat.me (the API only returns GitHub sign-ins to a fixed list of
  addresses), which checks the account owns the domain and hands the session back sealed with the
  `HANDOFF_SECRET` worker secret: bound to that domain and browser, valid for a minute, not kept on
  notes.pphat.me. See [`src/lib/handoff.ts`](src/lib/handoff.ts).
- `robots.txt` blocks all crawling there, and canonical URLs point at notes.pphat.me.
- Set up once on the `pphat.me` zone: SSL for SaaS on, a proxied fallback origin `custom.notes.pphat.me`
  (`AAAA 100::`), and the API's `NOTES_DOMAIN_ZONE_ID` plus the `NOTES_DOMAIN_CF_TOKEN` secret.

## Known limits

- An account signed in with GitHub is separate from an email account with the same address.
- Folder pins made while signed out aren't imported into the account.
- One custom domain per account.
- The API rate-limits per client IP, and every request reaches it from this worker, so writes share one
  bucket (20 a minute). Fine for personal use.
