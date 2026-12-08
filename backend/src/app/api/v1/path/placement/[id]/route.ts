import { route } from "@/lib/api";
import { BANK_BY_ID } from "@/lib/path/bank";
import { ownTest, progressOf, publicItem, review } from "@/lib/path/service";
import { oid } from "@/lib/services";

/** Resume a test: the current item (unanswered) or the finished result. */
export const GET = route({}, async ({ user, params }) => {
  const t = await ownTest(user._id, String(oid(params.id)));
  if (t.done) return { testId: String(t._id), done: true, result: t.result, review: review(t) };
  const item = t.current ? BANK_BY_ID.get(t.current.id) : undefined;
  return { testId: String(t._id), done: false, item: item ? publicItem(item, String(t._id)).view : null, ...progressOf(t) };
});
