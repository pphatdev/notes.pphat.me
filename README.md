# notes.pphat.me

Daily tasks and quick notes with keyboard-first access. Next.js 16 on Cloudflare Workers via
[OpenNext](https://opennext.js.org/cloudflare); data and auth live in **api.pphat.me**
(`/v1/api/notes`, `/v1/api/tasks`, email sign-in).

## How it fits together

```
browser ──(same-origin forms / server actions)──▶ notes worker (Next + OpenNext)
                                                    │  httpOnly cookies: notes_at (access), notes_rt (refresh)
                                                    └─(service binding API → blog-api; API_URL in dev)──▶ api.pphat.me
```

- The browser never sees the API or the tokens: every call is made server-side (BFF).
- **Refresh tokens rotate and a reused one revokes the whole session**, so refresh happens in one place only:
  server components redirect to `/auth/refresh` when the access cookie is missing; server actions refresh
  inline (Next runs a client's actions one at a time). Links use `prefetch={false}` for the same reason.
  See `src/lib/session.ts`.
- Auth is gated in `src/app/(app)/layout.tsx`, not middleware: OpenNext can't run Next 16's Node `proxy.ts`.

## Features

- **Today**: tasks for the day plus open tasks carried over from earlier days (flagged "from …"),
  prev/next day, move to today / +1 day, an inbox of undated tasks, quick note capture, recent notes.
- **Notes**: Markdown text, pin, search, paginated list, edit with ⌘/Ctrl+S.
- Shortcuts: `t` task · `n` note · `/` search · `[` `]` prev/next day · ⌘/Ctrl+Enter submit · ⌘/Ctrl+S save.
- Works without JavaScript (all mutations are plain forms → server actions).

## Develop

```sh
pnpm install
cp .dev.vars.example .dev.vars          # API_URL=http://localhost:8787
# in ../api.pphat.me: npm run migrate:local && npm run dev
pnpm dev                                # http://localhost:3001
```

Sign in with any verified email/password account in the API's DB (local: `node scripts/create-admin.js` in the API repo).

```sh
pnpm check      # typecheck + lint + unit tests
pnpm preview    # OpenNext build, run in workerd locally
pnpm deploy     # build + deploy the worker
pnpm cf-typegen # after changing wrangler.jsonc
```

## Deploy checklist

1. API first: `npm run migrate` in api.pphat.me (adds `notes` and `tasks`), then deploy the API.
2. `pnpm deploy` here. The `API` service binding expects the API worker to be named `blog-api`.
3. Attach the custom domain (`routes` in `wrangler.jsonc`).

## Known limits

- Email + password sign-in only (GitHub/Google accounts have no password yet).
- The API rate-limits per client IP, and every request reaches it from this worker, so writes share one
  bucket (20/min). Fine for personal use.
