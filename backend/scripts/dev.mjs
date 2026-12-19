// `npm run dev`: makes sure a MongoDB is reachable, seeds an empty database, then starts the API.
// - If MONGODB_URI points at a reachable server (your own mongod, Docker, Atlas) it is used as is.
// - Otherwise an embedded, persistent MongoDB (data in backend/.data/db) is started for local development.
import "dotenv/config";
import net from "node:net";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/english_tutor";
const u = new URL(uri);
const host = u.hostname;
const port = Number(u.port || 27017);

const reachable = () =>
  new Promise((ok) => {
    const s = net.connect({ host, port, timeout: 1500 });
    s.once("connect", () => (s.destroy(), ok(true)));
    s.once("error", () => ok(false));
    s.once("timeout", () => (s.destroy(), ok(false)));
  });

let mem;
if (u.protocol === "mongodb+srv:") {
  console.log(`[db] using MongoDB Atlas (${host})`);
} else if (await reachable()) {
  console.log(`[db] using MongoDB at ${host}:${port}`);
} else if (["127.0.0.1", "localhost"].includes(host)) {
  console.log(`[db] nothing on ${host}:${port}: starting an embedded dev MongoDB (first run downloads the mongod binary, ~100 MB)`);
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const dbPath = resolve(".data/db");
  mkdirSync(dbPath, { recursive: true });
  mem = await MongoMemoryServer.create({ instance: { port, ip: "127.0.0.1", dbPath, storageEngine: "wiredTiger" } });
  console.log(`[db] embedded MongoDB ready, data kept in backend/.data/db`);
} else {
  console.error(`[db] cannot reach MongoDB at ${host}:${port}. Start it or fix MONGODB_URI in backend/.env`);
  process.exit(1);
}

const next = spawn("npx", ["next", "dev", "-p", "3501"], { stdio: "inherit", shell: true });

// Seed on every start: the seed is idempotent (upserts by slug) and only adds content that is missing,
// so new lessons arrive after an update and admin edits are never overwritten.
// It runs in the background: on Atlas it takes ~20 s, and the API must not wait for it (the frontend would show "backend unreachable").
console.log("[db] syncing starter content (in background)");
spawn("npx", ["tsx", "scripts/seed.ts"], { stdio: "inherit", shell: true }).on("exit", (c) => console.log(`[db] starter content synced (exit ${c})`));
const stop = async () => {
  next.kill();
  await mem?.stop({ doCleanup: false });
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
next.on("exit", async (c) => {
  await mem?.stop({ doCleanup: false });
  process.exit(c ?? 0);
});
