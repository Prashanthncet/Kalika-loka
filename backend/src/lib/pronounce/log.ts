import type { Types } from "mongoose";
import { logActivity } from "../services";

/** Drill activity is logged best-effort: a logging failure must not hide the learner's result. */
export async function logDrill(userId: Types.ObjectId, detail: string) {
  try {
    await logActivity(userId, "drill", detail);
  } catch (e) {
    console.warn("[drill] activity not logged:", e instanceof Error ? e.message : "unknown error");
  }
}
