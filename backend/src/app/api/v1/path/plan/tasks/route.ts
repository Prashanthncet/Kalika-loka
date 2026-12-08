import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { StudyPlan } from "@/lib/models/path";

const body = z.object({ taskId: z.string().regex(/^w\d{1,2}d\d$/), done: z.boolean() });

/** Tick or untick a plan task. This only marks the plan; practice itself is logged by the feature the task opens. */
export const PATCH = route({}, async ({ req, user }) => {
  const { taskId, done } = body.parse(await req.json());
  const r = await StudyPlan.findOneAndUpdate(
    { userId: user._id },
    done ? { $addToSet: { doneTaskIds: taskId } } : { $pull: { doneTaskIds: taskId } },
    { returnDocument: "after" },
  ).lean();
  if (!r) throw new HttpError(404, "no_plan", "Make a study plan first.");
  return { doneTaskIds: r.doneTaskIds };
});
