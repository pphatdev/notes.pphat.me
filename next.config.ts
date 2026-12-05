import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { securityHeaders } from "./security-headers.mjs";

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders({ dev: isDev }) }];
  },
};

export default nextConfig;

// Exposes wrangler bindings/vars to `next dev` through getCloudflareContext().
initOpenNextCloudflareForDev();
