import { route } from "@/lib/api";
import { overview } from "@/lib/path/service";

/** Everything the /path page needs: last placement, active test, study plan, mastery map. */
export const GET = route({}, async ({ user }) => overview(user));
