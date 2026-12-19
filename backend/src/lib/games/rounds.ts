import { ERROR_POOL, GAP_POOL, ORDER_POOL, POLITE_POOL, SPELL_POOL, SPRINT_POOL } from "./pools";
import { HttpError } from "../api";
import { Vocab, Word } from "../models/content";
import { GameScore, GAMES, type GameId } from "../models/games";
import { LEVELS, type UserDoc } from "../models/user";
import type { ErrorItem, Level, OrderItem } from "./bank";
import type { GapItem, PoliteItem, SpellItem, SprintItem } from "./bank-quiz";
import { buildPairs, correctedSentence, pickItems, ROUND_SIZE, shuffle, shuffledTiles, tokens, wrongRange } from "./grade";

export const GAME_META: Record<GameId, { title: string; blurb: string }> = {
  detective: { title: "Error Detective", blurb: "Spot the one mistake, then fix it." },
  order: { title: "Sentence Order", blurb: "Put the word tiles in the right order." },
  pairs: { title: "Vocabulary Pairs", blurb: "Match each word with its meaning." },
  gap: { title: "Fill the Gap", blurb: "Choose the word that fits the sentence." },
  spell: { title: "Spell Bee", blurb: "Hear the word, then type its spelling." },
  sprint: { title: "Word Sprint", blurb: "Synonym or opposite? Answer fast." },
  polite: { title: "Say It Right", blurb: "Pick the most natural, polite thing to say." },
};

/** Number of hand-checked items per game for the hub (Pairs uses the learner's own words). */
export const BANK_COUNTS: Record<GameId, number> = {
  detective: ERROR_POOL.length,
  order: ORDER_POOL.length,
  pairs: 0,
  gap: GAP_POOL.length,
  spell: SPELL_POOL.length,
  sprint: SPRINT_POOL.length,
  polite: POLITE_POOL.length,
};

export function gameParam(g: string | undefined): GameId {
  if (!g || !(GAMES as readonly string[]).includes(g)) throw new HttpError(404, "not_found", "Unknown game.");
  return g as GameId;
}

/** Client payload for an Error Detective item (answers included so feedback is instant, even offline). */
export function detectiveView(it: ErrorItem) {
  const r = wrongRange(it);
  return {
    id: it.id,
    level: it.level,
    words: tokens(it.sentence),
    range: r,
    fix: it.fix,
    options: it.options.length ? shuffle(it.options) : [],
    why: it.why,
    corrected: correctedSentence(it),
  };
}

export function orderView(it: OrderItem) {
  const words = tokens(it.sentence);
  return { id: it.id, level: it.level, tiles: shuffledTiles(it.sentence).map((i) => words[i]), answer: it.sentence, alt: it.alt ?? [], hint: it.hint };
}

/** Choice games: options shuffled, answer included so feedback is instant (the server re-grades on save). */
export function gapView(it: GapItem) {
  return { id: it.id, level: it.level, sentence: it.sentence, options: shuffle(it.options), answer: it.answer, why: it.why };
}
export function sprintView(it: SprintItem) {
  return { id: it.id, level: it.level, word: it.word, kind: it.kind, options: shuffle(it.options), answer: it.answer };
}
export function politeView(it: PoliteItem) {
  return { id: it.id, level: it.level, situation: it.situation, options: shuffle(it.options), answer: it.answer, why: it.why };
}
/** Spell Bee: the word has to reach the device so the browser can speak it. Kannada gloss only for Kannada support. */
export function spellView(it: SpellItem, kannada: boolean) {
  return { id: it.id, level: it.level, word: it.word, alt: it.alt ?? [], meaning: it.meaning, kannada: kannada ? it.kannada : "", tip: it.tip };
}

/** How many recently served item ids to remember per learner per game. */
const SEEN_CAP = 3000;

/**
 * Pick a round the learner has not seen yet: items at their level first, then the next level up or down.
 * Served ids are remembered (GameScore.seen), so nothing repeats until the whole nearby pool has been played;
 * then that pool starts a fresh cycle (still avoiding the items the device just showed).
 */
export async function pickFresh<T extends { id: string; level: Level }>(bank: readonly T[], game: GameId, user: UserDoc, exclude: string[] = []): Promise<T[]> {
  const level = user.level as Level;
  const li = LEVELS.indexOf(level);
  const near = bank.filter((x) => Math.abs(LEVELS.indexOf(x.level) - li) <= 1);
  const pool = near.length >= ROUND_SIZE * 3 ? near : bank;
  const doc = await GameScore.findOne({ userId: user._id, game }, { seen: 1 }).lean();
  let seen = doc?.seen ?? [];
  const inPool = new Set(pool.map((x) => x.id));
  const seenSet = new Set(seen);
  const fresh = pool.filter((x) => !seenSet.has(x.id) && !exclude.includes(x.id)).length;
  if (fresh < ROUND_SIZE) seen = seen.filter((id) => !inPool.has(id)); // whole pool played: new cycle
  const items = pickItems(pool, level, ROUND_SIZE, Math.random, [...seen, ...exclude]);
  const next = [...seen.filter((id) => !items.some((x) => x.id === id)), ...items.map((x) => x.id)].slice(-SEEN_CAP);
  await GameScore.updateOne({ userId: user._id, game }, { $set: { seen: next } }, { upsert: true, setDefaultsOnInsert: false });
  return items;
}

export async function buildRound(game: GameId, user: UserDoc, exclude: string[] = []) {
  const level = user.level as Level;
  if (game === "detective") return { game, level, items: (await pickFresh(ERROR_POOL, game, user, exclude)).map(detectiveView) };
  if (game === "order") return { game, level, items: (await pickFresh(ORDER_POOL, game, user, exclude)).map(orderView) };
  if (game === "gap") return { game, level, items: (await pickFresh(GAP_POOL, game, user, exclude)).map(gapView) };
  if (game === "sprint") return { game, level, items: (await pickFresh(SPRINT_POOL, game, user, exclude)).map(sprintView) };
  if (game === "polite") return { game, level, items: (await pickFresh(POLITE_POOL, game, user, exclude)).map(politeView) };
  if (game === "spell") return { game, level, items: (await pickFresh(SPELL_POOL, game, user, exclude)).map((it) => spellView(it, user.supportLanguage === "kn")) };
  const own = await Vocab.find({ userId: user._id, meaning: { $nin: [null, ""] } }, { word: 1, meaning: 1, kannada: 1 }).limit(200).lean();
  const bank = await Word.find({ level }, { word: 1, meaning: 1, kannada: 1 }).lean();
  const more = bank.length >= ROUND_SIZE ? [] : await Word.find({ level: { $ne: level } }, { word: 1, meaning: 1, kannada: 1 }).limit(60).lean();
  const card = (w: { _id: unknown; word: string; meaning?: string | null; kannada?: string | null }) => ({ id: String(w._id), word: w.word, meaning: w.meaning ?? "", kannada: user.supportLanguage === "kn" ? (w.kannada ?? "") : "" });
  const pairs = buildPairs(own.map(card), [...bank, ...more].map(card), ROUND_SIZE);
  return { game, level, items: pairs, fromOwn: pairs.filter((p) => own.some((o) => String(o._id) === p.id)).length };
}
