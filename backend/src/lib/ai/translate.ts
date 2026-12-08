import { HttpError } from "../api";
import { TranslationSchema } from "../contracts";
import { env } from "../env";
import { translateKannadaToEnglish } from "../providers/aiservice";
import { chatJson, type ChatMsg } from "../providers/llm";
import { TRANSLATE_SYSTEM } from "./prompts";

export const hasKannada = (s: string) => /[ಀ-೿]/.test(s);

/** Stage 1 (IndicTrans2 faithful draft, or none when TRANSLATION_PROVIDER=llm) and the stage-2 prompt. */
export async function prepareTranslation(text: string): Promise<{ draft: string | null; engine: string; msgs: ChatMsg[] }> {
  if (!hasKannada(text)) throw new HttpError(400, "not_kannada", "Please enter text in Kannada script. For English, use the AI Tutor.");
  const draft = env().TRANSLATION_PROVIDER === "indictrans2" ? await translateKannadaToEnglish(text) : null;
  const user = draft ? `Kannada: ${text}\nMachine-translation draft (faithful, may be literal): ${draft}` : `Kannada: ${text}`;
  return {
    draft,
    engine: draft ? "IndicTrans2 + tutor LLM" : "tutor LLM only",
    msgs: [
      { role: "system", content: TRANSLATE_SYSTEM },
      { role: "user", content: user },
    ],
  };
}

/** Stage 2: the LLM teaches natural/professional versions (non-streaming; see /translate/stream for the streamed one). */
export async function translateAndTeach(text: string) {
  const { draft, engine, msgs } = await prepareTranslation(text);
  const result = await chatJson(TranslationSchema, msgs, "translate:teach");
  return { draft, engine, ...result };
}
