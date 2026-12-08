import type { Types } from "mongoose";
import { logActivity } from "../services";

/** Count library practice towards the streak. Never fails the student's request if logging fails. */
export async function logLibrary(userId: Types.ObjectId, detail: string) {
  try {
    await logActivity(userId, "library", detail);
  } catch (e) {
    console.warn("[library] activity not logged:", e instanceof Error ? e.message : "unknown");
  }
}
