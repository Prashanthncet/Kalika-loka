import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * "Is the server process answering?" Deliberately touches nothing else: this is for the host's health check,
 * which restarts the service when it fails. A database blip must not do that; /health reports the database.
 */
export function GET() {
  return NextResponse.json({ status: "ok" });
}
