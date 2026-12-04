// One command for local development:  node dev.mjs
// Starts the backend (:3501, with an embedded MongoDB if none is running) and the frontend (:3500).
import { spawn } from "node:child_process";

const run = (name, dir) => {
  const p = spawn("npm", ["run", "dev"], { cwd: dir, shell: true, stdio: ["ignore", "pipe", "pipe"] });
  const tag = (d) => d.toString().split(/\r?\n/).filter(Boolean).forEach((l) => console.log(`[${name}] ${l}`));
  p.stdout.on("data", tag);
  p.stderr.on("data", tag);
  p.on("exit", (c) => console.log(`[${name}] exited (${c})`));
  return p;
};
const procs = [run("backend", "backend"), run("frontend", "frontend")];
console.log("Open http://localhost:3500  (admin: http://localhost:3500/admin/login)");
const stop = () => procs.forEach((p) => p.kill());
process.on("SIGINT", () => (stop(), process.exit(0)));
