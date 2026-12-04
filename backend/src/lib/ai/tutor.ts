import { TutorResponse, TutorResponseSchema } from "../contracts";
import { checkGrammar } from "../providers/grammar";
import { chatJson, LlmOutputError } from "../providers/llm";
import { groundingNote, Learner, tutorMessages, tutorSystem, TutorMode } from "./prompts";

export type Turn = { role: "user" | "assistant"; text: string };

/** One tutor turn: LanguageTool grounding -> LLM -> Zod-validated contract (retry once) -> safe fallback. */
export async function runTutor(args: {
  mode: TutorMode;
  learner: Learner;
  history: Turn[];
  message: string;
  persona?: string;
}): Promise<{ result: TutorResponse; grammarEngine: "ok" | "unavailable"; degraded: boolean }> {
  const matches = args.mode === "explain" ? null : await checkGrammar(args.message);
  const msgs = tutorMessages(tutorSystem(args.mode, args.learner, args.persona), args.history, args.message, groundingNote(matches));
  try {
    const result = await chatJson(TutorResponseSchema, msgs, `tutor:${args.mode}`);
    return { result: { ...result, original: result.original || args.message }, grammarEngine: matches ? "ok" : "unavailable", degraded: false };
  } catch (e) {
    if (!(e instanceof LlmOutputError)) throw e;
    // Safe fallback: surface grammar-checker findings only, never fabricate a correction.
    return {
      result: {
        reply: "I had trouble forming a full answer. Please try rephrasing or send it again.",
        original: args.message,
        corrected: "",
        natural_alternative: "",
        issues: (matches ?? []).slice(0, 3).map((m) => ({
          category: m.category.toLowerCase(),
          span: args.message.slice(m.offset, m.offset + m.length),
          replacement: m.replacements[0] ?? "",
          explanation_simple: m.message,
          example: "",
        })),
        encouragement: "",
        retry_prompt: "",
        confidence: "low",
      },
      grammarEngine: matches ? "ok" : "unavailable",
      degraded: true,
    };
  }
}
