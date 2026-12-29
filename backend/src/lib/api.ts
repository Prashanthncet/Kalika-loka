import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Audience, getCurrentUser } from "./auth";
import { clientIpFrom } from "./client-ip";
import { connectDb } from "./db";
import { ProviderError } from "./providers/http";
import type { UserDoc } from "./models/user";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

/** Consistent error object: { error: { code, message, details? } } */
export function apiError(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

export function handleError(e: unknown) {
  if (e instanceof HttpError) return apiError(e.status, e.code, e.message, e.details);
  if (e instanceof ZodError) return apiError(400, "validation_error", "Invalid request", e.flatten().fieldErrors);
  if (e instanceof SyntaxError) return apiError(400, "bad_json", "Malformed JSON body");
  if (e instanceof ProviderError)
    return apiError(503, "provider_unavailable", `${e.provider} is unavailable. ${e.hint}`, { provider: e.provider });
  if (isDbDown(e)) {
    console.error("[api] database unreachable:", (e as Error).name);
    return apiError(503, "db_unavailable", "Can't reach the database right now. Please try again in a moment.");
  }
  console.error("[api]", e instanceof Error ? e.message : "unknown error"); // never log bodies/secrets
  return apiError(500, "internal_error", "Something went wrong. Please try again.");
}

/** Mongo connection/selection failures (Atlas DNS, network, paused cluster), not query bugs. */
function isDbDown(e: unknown) {
  const name = e instanceof Error ? e.name : "";
  return /^Mongo(oseServerSelection|ServerSelection|Network|NetworkTimeout|TopologyClosed)Error$/.test(name)
    || (e instanceof Error && /querySrv|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/.test(e.message) && /mongo/i.test(e.message + name));
}

type Ctx = { req: Request; user: UserDoc; params: Record<string, string>; url: URL };
type Opts = { aud?: Audience | null };

/**
 * Route wrapper: DB connect, auth (default student), error mapping.
 * Return a plain object (-> JSON 200) or a Response for custom status.
 */
export function route(opts: Opts, fn: (c: Ctx) => Promise<unknown>) {
  return async (req: Request, ctx: { params: Promise<Record<string, string>> }) => {
    try {
      await connectDb();
      const aud = opts.aud === undefined ? "student" : opts.aud;
      let user = null as UserDoc | null;
      if (aud) {
        user = (await getCurrentUser(aud)) as UserDoc | null;
        if (!user) throw new HttpError(401, "unauthenticated", "Sign in required.");
      }
      const out = await fn({ req, user: user as UserDoc, params: (await ctx?.params) ?? {}, url: new URL(req.url) });
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (e) {
      return handleError(e);
    }
  };
}

export async function jsonBody(req: Request) {
  return req.json();
}

// Minimal in-memory limiter. Per-instance only: swap for Redis when scaling horizontally.
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    // every new visitor adds an entry: drop the expired ones now and then
    if (hits.size >= 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  h.n += 1;
  return h.n <= max;
}

export function limitOrThrow(key: string, max: number, windowMs: number) {
  if (!rateLimit(key, max, windowMs)) throw new HttpError(429, "rate_limited", "Too many requests. Try again shortly.");
}

export function clientIp(req: Request) {
  if (!process.env.PROXY_SECRET && process.env.NODE_ENV === "production" && !warnedNoSecret) {
    warnedNoSecret = true;
    console.warn("[api] PROXY_SECRET is not set: per-network limits will count the proxy address, not each visitor.");
  }
  return clientIpFrom(req.headers);
}
let warnedNoSecret = false;
