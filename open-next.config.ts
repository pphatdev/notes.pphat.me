import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = {
  ...defineCloudflareConfig({}),
  // `pnpm build` is the whole worker build (it runs OpenNext), so OpenNext must call
  // plain `next build` for the Next.js step instead of `pnpm build`, or it would recurse.
  buildCommand: "pnpm run build:next",
};

export default config;
