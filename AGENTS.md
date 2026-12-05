<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project notes (notes.pphat.me)

See README.md for architecture. Rules that are easy to break:

- **Never refresh tokens from a server component.** The API revokes the whole session when a refresh token
  is reused. Use `loadWithSession` in pages and `runWithSession` in server actions (`src/lib/session.ts`).
- Keep `prefetch={false}` on `<Link>`: a prefetch can race the `/auth/refresh` redirect.
- No `middleware.ts` / `proxy.ts`: auth is gated in `src/app/(app)/layout.tsx` (OpenNext can't run Node Proxy).
- Bind server actions to ids **on the server** and pass them as props to client components; binding
  inside a client component and feeding it to `useActionState` hung the no-JS submit path.
- Validate API responses with the zod schemas in `src/lib/schemas.ts`; mirror API limits there.
- Run `pnpm check` and `npx opennextjs-cloudflare build` before declaring work done.
