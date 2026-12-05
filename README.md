# notes.pphat.me

<a href="https://notes.pphat.me">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.png">
    <img alt="notes.pphat.me home: search, bookmarks with folder tabs, today's tasks and quick notes" src="docs/cover-light.png">
  </picture>
</a>

A keyboard-first home for your bookmarks, today's tasks and quick notes. It works signed out (data stays
in the browser) or signed in (data lives in **[api.pphat.me](https://github.com/pphatdev/api.pphat.me)**).
Next.js 16 on Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare).

## Features

| Page | What's there |
| --- | --- |
| `/` | Spotlight search, bookmarks grid with folder tabs, today's tasks, quick note capture and recent notes |
| `/links` | Bookmarks by folder: add, edit, pin, folder colours, pinned folders first |
| `/links/[id]/icon` | Pick a bookmark's icon: the site's logo, an uploaded image or a tech-stack logo |
| `/today` | Tasks for any day, open tasks carried over from earlier days, an inbox of undated tasks |
| `/notes` | Markdown notes: pin, search, edit with ⌘/Ctrl+S |
| `/search` | Search across notes and bookmarks (domains and `#tags` too) |

- **Guest mode**: everything works signed out, saved in `localStorage`. After sign-in you're offered a
  one-click import into the account.
- **Sign in** with email and password, or with GitHub.
- **Shortcuts**: `H` home · `/` or ⌘/Ctrl+K search · `N` note · `T` task · `L` bookmark · `[` `]` prev/next
  day · ⌘/Ctrl+Enter submit · ⌘/Ctrl+S save note.
- Works before hydration: mutations are plain forms posting to server actions.

## How it fits together

```
browser ──(same-origin forms / server actions)──▶ notes worker (Next + OpenNext)
                                                    │  httpOnly cookies: notes_at (access), notes_rt (refresh)
                                                    └─(service binding API → blog-api; API_URL in dev)──▶ api.pphat.me
```

- **The browser never sees the API or the tokens.** Every call is made server-side.
- **Refresh tokens rotate, and a reused one revokes the whole session.** So refreshing happens in one place
  only: server components redirect to `/auth/refresh` when the access cookie is missing, and server actions
  refresh inline (Next runs a client's actions one at a time). Links use `prefetch={false}` for the same
  reason. See `src/lib/session.ts`.
- **GitHub sign-in**: `/auth/github` sets a short-lived pending cookie and sends you to the API's OAuth flow.
  The API returns to `/auth/callback` with tokens in the URL fragment, and the page posts them to
  `/auth/session`, which checks the origin and the pending cookie before storing them.
- **Signed out**, pages render the same views from `localStorage` (`src/lib/guest/`), so there is no auth
  middleware. OpenNext can't run Next 16's Node `proxy.ts` anyway.
- **Site icons** come from `/favicons/[host]`, a same-origin route that always answers with an image.

## Develop

```sh
pnpm install
cp .dev.vars.example .dev.vars          # API_URL=http://localhost:8787
# in ../api.pphat.me: npm run migrate:local && npm run dev
pnpm dev                                # http://localhost:3001
```

You can use the app signed out straight away. To sign in, use an account in the API's local database
(`node scripts/create-admin.js` in the API repo), or GitHub if the API has OAuth set up.

```sh
pnpm check      # typecheck + lint + unit tests
pnpm preview    # OpenNext build, run in workerd locally
pnpm deploy     # build + deploy the worker
pnpm cf-typegen # after changing wrangler.jsonc
```

## Deploy checklist

1. API first: apply its migrations to production, then deploy the API.
2. `pnpm run deploy` here. The `API` service binding expects the API worker to be named `blog-api`.
3. For GitHub sign-in, the API's `AUTH_REDIRECT_ALLOWLIST` must include `https://notes.pphat.me/auth/callback`.

## Known limits

- An account signed in with GitHub is separate from an email account with the same address.
- Folder pins made while signed out aren't imported into the account.
- The API rate-limits per client IP, and every request reaches it from this worker, so writes share one
  bucket (20/min). Fine for personal use.
