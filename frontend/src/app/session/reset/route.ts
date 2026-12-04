import { NextResponse, type NextRequest } from "next/server";

/** Stale or missing learner cookie: clear it and go home, where the proxy issues a fresh guest session. */
export function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/dashboard", req.url));
  res.cookies.delete("et_session");
  return res;
}
