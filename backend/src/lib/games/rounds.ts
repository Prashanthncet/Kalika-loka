import { HttpError } from "../api";
import { Vocab, Word } from "../models/content";
import { GAMES, type GameId } from "../models/games";
import type { UserDoc } from "../models/user";
import { ERROR_BANK, ORDER_BANK, type ErrorItem, type Level, type OrderItem } from "./bank";
import { buildPairs, correctedSentence, pickItems, ROUND_SIZE, shuffle, shuffledTiles, tokens, wrongRange } from "./grade";

export const GAME_META: Record<GameId, { title: string; blurb: string }> = {
  detective: { title: "Error Detective", blurb: "Spot the one mistake, then fix it." },
  order: { title: "Sentence Order", blurb: "Put the word tiles in the right order." },
  pairs: { title: "Vocabulary Pairs", blurb: "Match each word with its meaning." },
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

export async function buildRound(game: GameId, user: UserDoc, exclude: string[] = []) {
  const level = user.level as Level;
  if (game === "detective") return { game, level, items: pickItems(ERROR_BANK, level, ROUND_SIZE, Math.random, exclude).map(detectiveView) };
  if (game === "order") return { game, level, items: pickItems(ORDER_BANK, level, ROUND_SIZE, Math.random, exclude).map(orderView) };
  const own = await Vocab.find({ userId: user._id, meaning: { $nin: [null, ""] } }, { word: 1, meaning: 1, kannada: 1 }).limit(200).lean();
  const bank = await Word.find({ level }, { word: 1, meaning: 1, kannada: 1 }).lean();
  const more = bank.length >= ROUND_SIZE ? [] : await Word.find({ level: { $ne: level } }, { word: 1, meaning: 1, kannada: 1 }).limit(60).lean();
  const card = (w: { _id: unknown; word: string; meaning?: string | null; kannada?: string | null }) => ({ id: String(w._id), word: w.word, meaning: w.meaning ?? "", kannada: user.supportLanguage === "kn" ? (w.kannada ?? "") : "" });
  const pairs = buildPairs(own.map(card), [...bank, ...more].map(card), ROUND_SIZE);
  return { game, level, items: pairs, fromOwn: pairs.filter((p) => own.some((o) => String(o._id) === p.id)).length };
}
