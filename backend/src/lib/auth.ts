import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDb } from "./db";
import { env } from "./env";
import { User } from "./models/user";

export type Audience = "student" | "admin";
/** Separate cookie names: localhost shares cookies across ports, so apps must not clash. */
const COOKIE: Record<Audience, string> = { student: "et_session", admin: "et_admin" };
// Guests keep their progress for a year (sliding: the frontend proxy re-checks every visit); admins re-login weekly.
const MAX_AGE: Record<Audience, number> = { student: 60 * 60 * 24 * 365, admin: 60 * 60 * 24 * 7 };
const key = () => new TextEncoder().encode(env().AUTH_SECRET);

export async function createSession(aud: Audience, uid: string) {
  const token = await new SignJWT({ aud })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(uid)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE[aud]}s`)
    .sign(key());
  (await cookies()).set(COOKIE[aud], token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env().NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE[aud],
  });
}

export async function destroySession(aud: Audience) {
  (await cookies()).delete(COOKIE[aud]);
}

/** Returns the user for this audience; role is always re-read from the DB. */
export async function getCurrentUser(aud: Audience) {
  const token = (await cookies()).get(COOKIE[aud])?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub || payload.aud !== aud) return null;
    await connectDb();
    const user = await User.findById(payload.sub).lean();
    if (!user) return null;
    if (aud === "admin" && user.role !== "admin") return null;
    return user;
  } catch {
    return null;
  }
}
