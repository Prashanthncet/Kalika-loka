import { route } from "@/lib/api";
import { todaysFocus } from "@/lib/talk/focus";

/** Today's focus: the weakest open mistake category and a conversation topic that practises it (null when none). */
export const GET = route({}, async ({ user }) => ({ focus: await todaysFocus(user._id) }));
