import { HttpError } from "../api";
import { TranslationSchema } from "../contracts";
import { env } from "../env";
import { detectScript, LANGS } from "../languages";
import { translateToEnglish } from "../providers/aiservice";
import { chatJson, type ChatMsg } from "../providers/llm";
import { translateSystem } from "./prompts";

export const hasKannada = (s: string) => /[ಀ-೿]/.test(s);

/** Stage 1 (IndicTrans2 faithful draft, or none when TRANSLATION_PROVIDER=llm) and the stage-2 prompt. */
export async function prepareTranslation(text: string): Promise<{ draft: string | null; engine: string; msgs: ChatMsg[] }> {
  const lang = detectScript(text);
  if (!lang) throw new HttpError(400, "not_kannada", "Please type in Kannada or Telugu script. For English, use the AI Tutor.");
  const L = LANGS[lang];
  const draft = env().TRANSLATION_PROVIDER === "indictrans2" ? await translateToEnglish(text, L.indic) : null;
  const user = draft ? `${L.name}: ${text}\nMachine-translation draft (faithful, may be literal): ${draft}` : `${L.name}: ${text}`;
  return {
    draft,
    engine: draft ? "IndicTrans2 + tutor LLM" : "tutor LLM only",
    msgs: [
      { role: "system", content: translateSystem(L.name) },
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
