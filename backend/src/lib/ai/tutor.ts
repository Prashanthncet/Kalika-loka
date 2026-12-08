import { z } from "zod";
import { TutorResponse, TutorResponseSchema } from "../contracts";
import { checkGrammar, type GrammarMatch } from "../providers/grammar";
import { chat, chatJson, type ChatMsg, LlmOutputError } from "../providers/llm";
import { groundingNote, Learner, tutorMessages, tutorSystem, TutorMode } from "./prompts";

export type Turn = { role: "user" | "assistant"; text: string };
type TutorArgs = { mode: TutorMode; learner: Learner; history: Turn[]; message: string; persona?: string };
export type TutorOutcome = { result: TutorResponse; grammarEngine: "ok" | "unavailable"; degraded: boolean };

/** LanguageTool grounding + prompt. Shared by the JSON tutor and the streaming tutor. */
export async function prepareTutor(args: TutorArgs) {
  const matches = args.mode === "explain" ? null : await checkGrammar(args.message);
  const msgs = tutorMessages(tutorSystem(args.mode, args.learner, args.persona), args.history, args.message, groundingNote(matches));
  return { msgs, matches, grammarEngine: (matches ? "ok" : "unavailable") as TutorOutcome["grammarEngine"] };
}

/** Safe fallback: surface grammar-checker findings only, never fabricate a correction. */
export function fallbackTutor(message: string, matches: GrammarMatch[] | null): TutorResponse {
  return {
    reply: "I had trouble forming a full answer. Please try rephrasing or send it again.",
    original: message,
    corrected: "",
    natural_alternative: "",
    issues: (matches ?? []).slice(0, 3).map((m) => ({
      category: m.category.toLowerCase(),
      span: message.slice(m.offset, m.offset + m.length),
      replacement: m.replacements[0] ?? "",
      explanation_simple: m.message,
      example: "",
    })),
    encouragement: "",
    retry_prompt: "",
    confidence: "low",
  };
}

/** One tutor turn: LanguageTool grounding -> LLM -> Zod-validated contract (retry once) -> safe fallback. */
export async function runTutor(args: TutorArgs): Promise<TutorOutcome> {
  const { msgs, matches, grammarEngine } = await prepareTutor(args);
  try {
    const result = await chatJson(TutorResponseSchema, msgs, `tutor:${args.mode}`);
    return { result: { ...result, original: result.original || args.message }, grammarEngine, degraded: false };
  } catch (e) {
    if (!(e instanceof LlmOutputError)) throw e;
    return { result: fallbackTutor(args.message, matches), grammarEngine, degraded: true };
  }
}

/**
 * Schema for the streamed tutor reply. Any JSON object passes the stream (so a contract miss does not end
 * in an error event); `settleTutor` then checks it against the real contract, repairs once, or falls back.
 */
export const LooseTutor = z.unknown().transform((raw) => {
  const r = TutorResponseSchema.safeParse(raw);
  if (r.success) return { parsed: r.data as TutorResponse | null, raw, problem: "" };
  return { parsed: null as TutorResponse | null, raw, problem: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
});
export type LooseTutorOut = z.output<typeof LooseTutor>;

/** Validated contract from a streamed reply: as-is, after one repair call, or the safe fallback. */
export async function settleTutor(out: LooseTutorOut, msgs: ChatMsg[], message: string, matches: GrammarMatch[] | null, task: string): Promise<{ result: TutorResponse; degraded: boolean }> {
  let parsed = out.parsed;
  if (!parsed) {
    const repaired = await chat(
      [...msgs, { role: "assistant", content: JSON.stringify(out.raw) }, { role: "user", content: `Your JSON was invalid (${out.problem}). Reply again with ONLY the corrected JSON object.` }],
      `${task}:repair`,
    );
    try {
      const r = TutorResponseSchema.safeParse(JSON.parse(repaired));
      if (r.success) parsed = r.data;
    } catch {
      /* not JSON: fall back below */
    }
  }
  if (!parsed) return { result: fallbackTutor(message, matches), degraded: true };
  return { result: { ...parsed, original: parsed.original || message }, degraded: false };
}
