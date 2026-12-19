/**
 * Address used for per-network rate limits.
 *
 * Trust rules (the only header a client could fake is the one it sends itself):
 * - Requests from the frontend proxy carry PROXY_SECRET. The proxy forwards the real client address as the
 *   single entry in X-Forwarded-For, so the first entry is trusted.
 * - Any other request (for example a direct hit on the public API host, or a rewrite from Vercel): use the LAST
 *   entry. A hosting proxy appends the address it actually received the request from, so a client that reaches
 *   the server directly cannot change that entry by sending its own header.
 *
 * Without PROXY_SECRET everything behaves like before for local development (first entry).
 */
export function clientIpFrom(headers: Headers, secret = process.env.PROXY_SECRET): string {
  const parts = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return "local";
  if (!secret) return parts[0];
  if (headers.get("x-proxy-secret") === secret) return parts[0];
  return parts[parts.length - 1];
}
