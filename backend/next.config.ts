import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: process.cwd() }, // a stray lockfile in the home folder otherwise confuses root detection
  poweredByHeader: false,
  serverExternalPackages: ["mongoose"],
};

export default config;
