// `npm start`: serves the built API on $PORT (set by hosts such as Render) or 3501 locally, and keeps it up.
// Works on Windows and Linux.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");
const port = process.env.PORT || "3501";

// Restart after a crash, but give up if it keeps dying, so the host sees the failure and shows the logs.
const MAX_CRASHES = 5;
const WINDOW_MS = 60_000;
let crashes = [];
let child;
let stopping = false;

function run() {
  // Keep connections open longer than the host's load balancer does, which otherwise causes random 502s.
  child = spawn(process.execPath, [nextBin, "start", "-p", port, "--keepAliveTimeout", "120000"], { stdio: "inherit" });
  child.on("exit", (code, signal) => {
    if (stopping) process.exit(code ?? 0);
    const now = Date.now();
    crashes = [...crashes.filter((t) => now - t < WINDOW_MS), now];
    console.error(`[start] the API stopped (${signal ?? `exit code ${code}`}).`);
    if (crashes.length >= MAX_CRASHES) {
      console.error(`[start] ${MAX_CRASHES} crashes within a minute: giving up.`);
      process.exit(code || 1); // a killed process has no exit code: that is still a failure
    }
    setTimeout(run, 1000 * crashes.length);
  });
}

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    stopping = true;
    if (child.exitCode !== null || child.signalCode !== null) process.exit(0); // waiting to restart
    child.kill(sig);
  });
}

run();

// Render's free plan stops a service after 15 minutes without requests. Asking for our own public address
// counts as one. This cannot wake a stopped service, so an outside monitor is still a good backup.
// Render sets RENDER_EXTERNAL_URL itself; KEEP_AWAKE=false turns this off.
const self = process.env.RENDER_EXTERNAL_URL;
if (self && process.env.KEEP_AWAKE !== "false") {
  setInterval(() => {
    fetch(`${self}/api/v1/live`, { signal: AbortSignal.timeout(30_000) }).catch(() => console.error("[start] keep-awake request failed"));
  }, 10 * 60_000).unref();
}
