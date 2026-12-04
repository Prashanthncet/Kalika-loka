import { HttpError } from "../api";
import { TranslationSchema } from "../contracts";
import { env } from "../env";
import { translateKannadaToEnglish } from "../providers/aiservice";
import { chatJson } from "../providers/llm";
import { TRANSLATE_SYSTEM } from "./prompts";

export const hasKannada = (s: string) => /[ಀ-೿]/.test(s);

/** Stage 1: IndicTrans2 faithful draft (or none when TRANSLATION_PROVIDER=llm). Stage 2: LLM teaches natural/professional versions. */
export async function translateAndTeach(text: string) {
  if (!hasKannada(text)) throw new HttpError(400, "not_kannada", "Please enter text in Kannada script. For English, use the AI Tutor.");
  const draft = env().TRANSLATION_PROVIDER === "indictrans2" ? await translateKannadaToEnglish(text) : null;
  const user = draft ? `Kannada: ${text}\nMachine-translation draft (faithful, may be literal): ${draft}` : `Kannada: ${text}`;
  const result = await chatJson(
    TranslationSchema,
    [
      { role: "system", content: TRANSLATE_SYSTEM },
      { role: "user", content: user },
    ],
    "translate:teach",
  );
  return { draft, engine: draft ? "IndicTrans2 + tutor LLM" : "tutor LLM only", ...result };
}
