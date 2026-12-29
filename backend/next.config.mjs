/** Plain JavaScript so the server does not have to compile its own settings every time it starts.
 * @type {import("next").NextConfig} */
const config = {
  turbopack: { root: process.cwd() }, // a stray lockfile in the home folder otherwise confuses root detection
  poweredByHeader: false,
  experimental: { preloadEntriesOnStart: false },
  serverExternalPackages: ["mongoose"],
};

export default config;
