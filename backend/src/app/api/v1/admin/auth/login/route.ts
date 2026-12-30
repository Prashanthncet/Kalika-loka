import bcrypt from "bcryptjs";
import { apiError, clientIp, rateLimit, route } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { User } from "@/lib/models/user";
import { loginSchema } from "@/lib/validators";

const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);

export const POST = route({ aud: null }, async ({ req }) => {
  const body = loginSchema.parse(await req.json());
  const user = await User.findOne({ username: body.username }).select("+passwordHash");
  const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  // Same message for unknown user, wrong password and non-admin: no account enumeration.
  if (!user || !ok || user.role !== "admin") {
    // Throttle only failed attempts, so signing in correctly never locks the admin out.
    if (!rateLimit(`alogin:${clientIp(req)}:${body.username}`, 10, 15 * 60_000)) return apiError(429, "rate_limited", "Too many attempts. Try again later.");
    return apiError(401, "invalid_credentials", "Incorrect username or password.");
  }
  await createSession("admin", String(user._id));
  return { ok: true };
});
