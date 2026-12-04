import { NextResponse } from "next/server";
import { apiError, clientIp, rateLimit, route } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { User } from "@/lib/models/user";

/**
 * Students have no login: the first visit creates an anonymous learner and an httpOnly cookie.
 * The frontend proxy calls this once per browser. Rate-limited so it cannot be used to spam users.
 */
export const POST = route({ aud: null }, async ({ req }) => {
  if (!rateLimit(`guest:${clientIp(req)}`, 30, 60 * 60_000)) return apiError(429, "rate_limited", "Too many new sessions from this network. Try again later.");
  const user = await User.create({ guest: true });
  await createSession("student", String(user._id));
  return NextResponse.json({ ok: true }, { status: 201 });
});
