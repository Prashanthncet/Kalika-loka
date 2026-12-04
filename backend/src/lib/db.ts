import mongoose from "mongoose";
import { env } from "./env";
import { User } from "./models/user";

const g = globalThis as unknown as { _mongoose?: { conn?: typeof mongoose; p?: Promise<typeof mongoose> } };
const cache = (g._mongoose ??= {});

export async function connectDb() {
  if (cache.conn) return cache.conn;
  cache.p ??= mongoose.connect(env().MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    cache.conn = await cache.p;
    // Older databases had a plain unique email index that rejects a second guest; align it once per process.
    await User.syncIndexes().catch(() => undefined);
  } catch (e) {
    cache.p = undefined;
    throw e;
  }
  return cache.conn;
}
