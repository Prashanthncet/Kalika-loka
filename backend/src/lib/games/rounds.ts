import { HttpError } from "../api";
import { Vocab, Word } from "../models/content";
import { GAMES, type GameId } from "../models/games";
import type { UserDoc } from "../models/user";
import { ERROR_BANK, ORDER_BANK, type ErrorItem, type Level, type OrderItem } from "./bank";
import { GAP_BANK, POLITE_BANK, SPELL_BANK, SPRINT_BANK, type GapItem, type PoliteItem, type SpellItem, type SprintItem } from "./bank-quiz";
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
  detective: ERROR_BANK.length,
  order: ORDER_BANK.length,
  pairs: 0,
  gap: GAP_BANK.length,
  spell: SPELL_BANK.length,
  sprint: SPRINT_BANK.length,
  polite: POLITE_BANK.length,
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

export async function buildRound(game: GameId, user: UserDoc, exclude: string[] = []) {
  const level = user.level as Level;
  if (game === "detective") return { game, level, items: pickItems(ERROR_BANK, level, ROUND_SIZE, Math.random, exclude).map(detectiveView) };
  if (game === "order") return { game, level, items: pickItems(ORDER_BANK, level, ROUND_SIZE, Math.random, exclude).map(orderView) };
  if (game === "gap") return { game, level, items: pickItems(GAP_BANK, level, ROUND_SIZE, Math.random, exclude).map(gapView) };
  if (game === "sprint") return { game, level, items: pickItems(SPRINT_BANK, level, ROUND_SIZE, Math.random, exclude).map(sprintView) };
  if (game === "polite") return { game, level, items: pickItems(POLITE_BANK, level, ROUND_SIZE, Math.random, exclude).map(politeView) };
  if (game === "spell") return { game, level, items: pickItems(SPELL_BANK, level, ROUND_SIZE, Math.random, exclude).map((it) => spellView(it, user.supportLanguage === "kn")) };
  const own = await Vocab.find({ userId: user._id, meaning: { $nin: [null, ""] } }, { word: 1, meaning: 1, kannada: 1 }).limit(200).lean();
  const bank = await Word.find({ level }, { word: 1, meaning: 1, kannada: 1 }).lean();
  const more = bank.length >= ROUND_SIZE ? [] : await Word.find({ level: { $ne: level } }, { word: 1, meaning: 1, kannada: 1 }).limit(60).lean();
  const card = (w: { _id: unknown; word: string; meaning?: string | null; kannada?: string | null }) => ({ id: String(w._id), word: w.word, meaning: w.meaning ?? "", kannada: user.supportLanguage === "kn" ? (w.kannada ?? "") : "" });
  const pairs = buildPairs(own.map(card), [...bank, ...more].map(card), ROUND_SIZE);
  return { game, level, items: pairs, fromOwn: pairs.filter((p) => own.some((o) => String(o._id) === p.id)).length };
}
