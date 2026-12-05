import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { securityHeaders } from "./security-headers.mjs";

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders({ dev: isDev }) },
      // Site icons are per-user (auth-gated) but stable: let the browser keep them for a week.
      { source: "/favicons/:host", headers: [{ key: "Cache-Control", value: "private, max-age=604800" }] },
    ];
  },
};

export default nextConfig;

// Exposes wrangler bindings/vars to `next dev` through getCloudflareContext().
initOpenNextCloudflareForDev();
