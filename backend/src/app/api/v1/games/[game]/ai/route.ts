import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import type { Level } from "@/lib/games/bank";
import { sanitizeErrorItem, sanitizeOrderItem } from "@/lib/games/grade";
import { detectiveView, GAME_META, gameParam, orderView } from "@/lib/games/rounds";
import { chatJson, LlmOutputError } from "@/lib/providers/llm";

const DetectiveSchema = z.object({ items: z.array(z.object({ sentence: z.string(), wrong: z.string(), fix: z.string().default(""), correct: z.string().default(""), why: z.string() })).max(8) });
const OrderSchema = z.object({ items: z.array(z.object({ sentence: z.string(), hint: z.string().default("") })).max(8) });

const PROMPTS = {
  detective: (level: string) =>
    `Make 5 short English sentences for Indian college students (level: ${level}). Each has exactly ONE common mistake (Indian-English habits or grammar).
Reply with ONLY JSON: {"items":[{"sentence": string, "wrong": string (the wrong word(s), copied exactly from the sentence), "fix": string (replacement, "" to delete), "correct": string (the whole corrected sentence), "why": string (one short line)}]}
Make sure the original sentence really is wrong and "correct" really is right.`,
  order: (level: string) =>
    `Make 5 correct, natural English sentences (6-12 words) about college or daily life in India, for level: ${level}.
Reply with ONLY JSON: {"items":[{"sentence": string, "hint": string (a short grammar hint, max 8 words)}]}`,
};

/** Optional "More rounds (AI)": 5 fresh items from the language model, checked before use. */
export const POST = route({}, async ({ user, params }) => {
  const game = gameParam(params.game);
  if (game === "pairs") throw new HttpError(400, "not_supported", "Vocabulary Pairs uses your own words, so it needs no AI.");
  if (game !== "detective" && game !== "order") throw new HttpError(400, "not_supported", `${GAME_META[game].title} is played only from its hand-checked bank, so it has no AI rounds.`);
  limitOrThrow(`game-ai:${user._id}`, 4, 60_000);
  const level = user.level as Level;
  const stamp = Date.now().toString(36);
  const messages = [
    { role: "system" as const, content: PROMPTS[game](level) },
    { role: "user" as const, content: "5 items, please." },
  ];
  try {
    if (game === "detective") {
      const out = await chatJson(DetectiveSchema, messages, "games:ai");
      const items = out.items.map((r, i) => sanitizeErrorItem(r, level, `ai-${stamp}-${i}`)).filter((x) => x !== null);
      if (!items.length) throw new LlmOutputError("no usable items");
      return { items: items.map(detectiveView) };
    }
    const out = await chatJson(OrderSchema, messages, "games:ai");
    const items = out.items.map((r, i) => sanitizeOrderItem(r, level, `ai-${stamp}-${i}`)).filter((x) => x !== null);
    if (!items.length) throw new LlmOutputError("no usable items");
    return { items: items.map(orderView) };
  } catch (e) {
    if (e instanceof LlmOutputError) throw new HttpError(502, "bad_model_output", "The AI could not make new items this time. The regular rounds still work.");
    throw e;
  }
});
