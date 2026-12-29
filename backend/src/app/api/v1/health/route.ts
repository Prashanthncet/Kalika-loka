import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // A real round trip: a cached connection alone would still say "up" after the database has gone.
    await Promise.race([
      connectDb().then(() => mongoose.connection.db!.admin().ping()),
      new Promise((_, reject) => (timer = setTimeout(() => reject(new Error("db_timeout")), 8000))),
    ]);
    return NextResponse.json({ status: "ok", db: "up" });
  } catch {
    return NextResponse.json({ status: "degraded", db: "down" }, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}
