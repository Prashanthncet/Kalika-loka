import { route } from "@/lib/api";
import { getDisabledPages } from "@/lib/services";

/** Student sections the admin has turned off, so the app can hide them and block direct visits. */
export const GET = route({ aud: "student" }, async () => ({ disabled: await getDisabledPages() }));
