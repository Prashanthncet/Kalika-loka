import { route } from "@/lib/api";
import { utcDay } from "@/lib/learning";
import { Activity } from "@/lib/models/content";
import { logActivity } from "@/lib/services";

/** "I said it aloud": counts once per day towards streak and XP. */
export const POST = route({}, async ({ user }) => {
  const done = await Activity.exists({ userId: user._id, day: utcDay(), type: "daily_phrase" });
  if (!done) await logActivity(user._id, "daily_phrase");
  return { ok: true };
});
