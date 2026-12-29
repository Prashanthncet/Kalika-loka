import { NextResponse, type NextRequest } from "next/server";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:3501";
// Shared with the backend (PROXY_SECRET): lets it trust the client address this proxy forwards.
const PROXY_SECRET = process.env.PROXY_SECRET;

/** The backend could not make a session: let the page show the "waking up" screen (see requireUser). */
function unavailable(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-backend-down", "1");
  return NextResponse.next({ request: { headers } });
}

/**
 * Students have no login page. The first visit asks the backend for an anonymous learner session and
 * stores its httpOnly cookie, so the very same request already renders with a session.
 * Admin pages are gated by the separate admin cookie (the backend re-verifies the role on every call).
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (/\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next(); // static files never create learners
  if (pathname === "/landing") return NextResponse.next(); // the public landing page never creates learners

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return NextResponse.next();
    if (!req.cookies.get("et_admin")) return NextResponse.redirect(new URL("/admin/login", req.url));
    return NextResponse.next();
  }

  if (req.cookies.get("et_session")) return NextResponse.next();
  // Link prefetches must not create learners.
  if (req.headers.get("next-router-prefetch") || req.headers.get("purpose") === "prefetch") return NextResponse.next();

  try {
    const res = await fetch(`${BACKEND}/api/v1/session/guest`, {
      method: "POST",
      headers: {
        // The hosting edge appends the real client address last; forward only that one entry.
        "x-forwarded-for": (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean).pop() ?? "127.0.0.1",
        ...(PROXY_SECRET ? { "x-proxy-secret": PROXY_SECRET } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const set = res.headers.getSetCookie();
    if (!res.ok || set.length === 0) return unavailable(req);
    const headers = new Headers(req.headers);
    headers.set("cookie", [req.headers.get("cookie"), ...set.map((c) => c.split(";")[0])].filter(Boolean).join("; "));
    const out = NextResponse.next({ request: { headers } });
    for (const c of set) out.headers.append("set-cookie", c);
    return out;
  } catch {
    return unavailable(req);
  }
}

export const config = { matcher: ["/((?!api/|_next/).*)"] };
