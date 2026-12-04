import { route } from "@/lib/api";
import { Vocab, Word } from "@/lib/models/content";

/** Daily 5-word challenge: words from the curated bank the learner has not saved yet; rotates by day. */
export const GET = route({}, async ({ user }) => {
  const owned = (await Vocab.find({ userId: user._id }, { word: 1 }).lean()).map((v) => v.word);
  const pool = await Word.find({ word: { $nin: owned }, level: user.level }).sort({ word: 1 }).lean();
  const all = pool.length >= 5 ? pool : await Word.find({ word: { $nin: owned } }).sort({ word: 1 }).lean();
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const start = all.length ? (dayIndex * 5) % all.length : 0;
  const picked = all.length <= 5 ? all : [...all.slice(start), ...all.slice(0, start)].slice(0, 5);
  return { words: picked.map((w) => ({ word: w.word, meaning: w.meaning, kannada: w.kannada, example: w.example })) };
});
