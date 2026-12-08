import type { NextConfig } from "next";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:3501";

const config: NextConfig = {
  turbopack: { root: process.cwd() }, // a stray lockfile in the home folder otherwise confuses root detection
  poweredByHeader: false,
  // The local CPU model can take minutes on long tasks; the default 30 s proxy timeout would cut API calls.
  experimental: { proxyTimeout: 300_000 },
  // Same-origin API: the browser only talks to this app, so no CORS and cookies stay first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND}/api/:path*` }];
  },
};

export default config;
