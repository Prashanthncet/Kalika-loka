import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:3501";

export type Me = {
  id: string;
  name: string;
  guest: boolean;
  supportLanguage: "kn" | "en";
  level: "beginner" | "elementary" | "intermediate" | "advanced";
  goal: "college" | "interview" | "placement" | "daily_conversation" | "presentations";
  dailyTargetMinutes: number;
  onboardingComplete: boolean;
  audioConsent: boolean;
};
export type AdminMe = { id: string; name: string; email: string };

export class BackendDown extends Error {
  constructor() {
    super("backend_unreachable");
  }
}

/** Server-side call to the backend (rewrites do not apply here): forward the cookie by hand. null = not signed in. */
async function fetchAs<T>(path: string, cookie: string): Promise<T | null> {
  let res: Response | undefined;
  // The API may still be starting (dev server, restart): retry connection failures briefly before giving up.
  for (let attempt = 0; attempt < 4 && !res; attempt++) {
    try {
      res = await fetch(`${BACKEND}/api/v1${path}`, { headers: { cookie }, cache: "no-store", signal: AbortSignal.timeout(20000) });
    } catch {
      if (attempt === 3) throw new BackendDown();
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  if (!res) throw new BackendDown();
  if (res.status === 401) return null;
  if (!res.ok) throw new BackendDown();
  return (await res.json()) as T;
}

export const getMe = cache(async (): Promise<Me | null> => {
  const token = (await cookies()).get("et_session")?.value;
  return token ? fetchAs<Me>("/me", `et_session=${token}`) : null;
});

export const getAdmin = cache(async (): Promise<AdminMe | null> => {
  const token = (await cookies()).get("et_admin")?.value;
  return token ? fetchAs<AdminMe>("/admin/me", `et_admin=${token}`) : null;
});

/** A missing/unknown learner (new browser, wiped database) simply gets a fresh guest session. */
export async function requireUser() {
  const me = await getMe();
  if (!me) redirect("/session/reset");
  return me;
}

export async function requireAdmin() {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  return a;
}
