import { route } from "@/lib/api";
import { destroySession } from "@/lib/auth";

export const POST = route({ aud: null }, async () => {
  await destroySession("admin");
  return { ok: true };
});
