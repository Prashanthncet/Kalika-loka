import mongoose from "mongoose";
import { env } from "./env";
import { User } from "./models/user";

const g = globalThis as unknown as { _mongoose?: { conn?: typeof mongoose; p?: Promise<typeof mongoose> } };
const cache = (g._mongoose ??= {});

const open = () => mongoose.connect(env().MONGODB_URI, { serverSelectionTimeoutMS: 5000, maxPoolSize: 10 });

/** A failed connect (Atlas DNS/network blip on a cold start) should not turn into a 500: retry once. */
async function openWithRetry() {
  try {
    return await open();
  } catch {
    await mongoose.disconnect().catch(() => undefined);
    await new Promise((r) => setTimeout(r, 500));
    return open();
  }
}

export async function connectDb() {
  if (cache.conn) return cache.conn;
  cache.p ??= openWithRetry();
  try {
    cache.conn = await cache.p;
  } catch (e) {
    cache.p = undefined;
    throw e;
  }
  // Older databases had a plain unique email index that rejects a second guest; align it once per process.
  // In the background so the first request is not held up by an index build on Atlas.
  void User.syncIndexes().catch(() => undefined);
  return cache.conn;
}
