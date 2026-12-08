import { limitOrThrow, route } from "@/lib/api";
import { BANK } from "@/lib/path/bank";
import { initialState, pickNext } from "@/lib/path/placement";
import { progressOf, publicItem } from "@/lib/path/service";
import { PlacementTest } from "@/lib/models/path";

/** Start a new placement test (abandons any unfinished one). Returns the first item without its answer. */
export const POST = route({}, async ({ user }) => {
  limitOrThrow(`placement:${user._id}`, 10, 60 * 60_000);
  await PlacementTest.deleteMany({ userId: user._id, done: false });
  const state = initialState();
  const test = await PlacementTest.create({ userId: user._id, state, answers: [] });
  const item = pickNext(state, BANK)!;
  const { view, options } = publicItem(item, String(test._id));
  await PlacementTest.updateOne({ _id: test._id }, { $set: { current: { id: item.id, options } } });
  return { testId: String(test._id), item: view, ...progressOf(test) };
});
