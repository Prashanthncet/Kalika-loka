import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { env } from "@/lib/env";
import { detectScript, isNativeLang, LANGS, NATIVE_LANGS } from "@/lib/languages";
import { logActivity, requireFlag } from "@/lib/services";
import { translateCached } from "@/lib/translate-cache";

/** English -> Kannada/Telugu/Hindi: IndicTrans2 when configured (best), otherwise the hosted language model. A meaning check, not a tutor rewrite. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("translator");
  limitOrThrow(`tr-en:${user._id}`, 15, 60_000);
  const { text, lang } = z.object({ text: z.string().trim().min(1).max(500), lang: z.enum(NATIVE_LANGS).optional() }).parse(await req.json());
  if (detectScript(text)) throw new HttpError(400, "not_english", "Please enter English text here. For your own language, use the other tab.");
  const target = lang ?? (isNativeLang(user.supportLanguage) ? user.supportLanguage : "kn");
  const L = LANGS[target];
  // Shared cache: the same English text is translated by the model (or IndicTrans2) only once per language.
  const [translated] = await translateCached([text], target);
  if (!translated) throw new HttpError(503, "translation_failed", "Could not translate this right now. Please try again.");
  const engine = env().TRANSLATION_PROVIDER === "indictrans2" ? `IndicTrans2 (English to ${L.name})` : `${env().LLM_MODEL} (language model)`;
  await logActivity(user._id, "translate");
  return { source: text, lang: target, translated, engine };
});
