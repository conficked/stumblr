import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  outputFileTracingExcludes: {
    "/*": [
      "data/**/*.sqlite",
      "data/**/*.sqlite-*",
      "data/**/*.sqlite3",
      "data/**/*.sqlite3-*",
      "data/**/*.db",
      "data/**/*.db-*",
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    useTypeScriptCli: false,
  },
  async headers() {
    const headers = buildSecurityHeaders();
    const fixtureHeaders = buildSecurityHeaders({ frameAncestors: "'self'" });

    return [
      {
        source: "/fixtures/:path*",
        headers: Object.entries(fixtureHeaders).map(([key, value]) => ({
          key,
          value,
        })),
      },
      {
        source: "/((?!fixtures/).*)",
        headers: Object.entries(headers).filter(([key]) => key !== "Content-Security-Policy").map(([key, value]) => ({
          key,
          value,
        })),
      },
    ];
  },
};

export default nextConfig;
