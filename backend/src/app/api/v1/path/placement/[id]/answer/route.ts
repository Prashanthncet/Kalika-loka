import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { BANK, BANK_BY_ID } from "@/lib/path/bank";
import { applyAnswer, estimate, isDone, pickNext } from "@/lib/path/placement";
import { ownTest, progressOf, publicItem, review } from "@/lib/path/service";
import { PlacementTest } from "@/lib/models/path";
import { logActivity, oid } from "@/lib/services";

const body = z.object({ itemId: z.string().min(1).max(20), choice: z.number().int().min(-1).max(3) }); // -1 = "I don't know"

const stale = () => new HttpError(409, "stale_item", "That question was already answered. Reload to continue.");

/** Grade one answer on the server, move the staircase, return the next item or the result. */
export const POST = route({}, async ({ req, user, params }) => {
  const { itemId, choice } = body.parse(await req.json());
  const t = await ownTest(user._id, String(oid(params.id)));
  if (t.done) throw new HttpError(409, "finished", "This test is already finished.");
  if (!t.current || t.current.id !== itemId) throw stale();
  const item = BANK_BY_ID.get(itemId)!;
  const chosen = choice < 0 ? "(not sure)" : t.current.options[choice];
  const correct = chosen === item.options[0];
  const state = applyAnswer(t.state, item, correct);
  const answers = [...t.answers, { id: itemId, choice: chosen, correct }];

  const next = isDone(state, BANK.length) ? null : pickNext(state, BANK);
  if (!next) {
    const result = estimate(state.history);
    const w = await PlacementTest.updateOne({ _id: t._id, "current.id": itemId }, { $set: { state, answers, current: null, done: true, result } });
    if (!w.modifiedCount) throw stale();
    // The result is already saved; a failed activity log must not lose it.
    await logActivity(user._id, "placement", `${result.cefr} · ${result.correct}/${result.answered}`).catch((e: Error) => console.warn("[path] activity log failed:", e.message));
    return { done: true, result, review: review({ answers }) };
  }
  const { view, options } = publicItem(next, String(t._id));
  const w = await PlacementTest.updateOne({ _id: t._id, "current.id": itemId }, { $set: { state, answers, current: { id: next.id, options } } });
  if (!w.modifiedCount) throw stale(); // a double tap: the other request already moved on
  return { done: false, item: view, ...progressOf({ state }) };
});
