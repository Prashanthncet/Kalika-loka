import { z } from "zod";
import { hasKannada } from "@/lib/ai/translate";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { env } from "@/lib/env";
import { translateEnglishToKannada } from "@/lib/providers/aiservice";
import { chatJson } from "@/lib/providers/llm";
import { logActivity, requireFlag } from "@/lib/services";

/** English -> Kannada: IndicTrans2 when configured (best), otherwise the hosted language model. A meaning check, not a tutor rewrite. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("translator");
  limitOrThrow(`tr-en:${user._id}`, 15, 60_000);
  const { text } = z.object({ text: z.string().trim().min(1).max(500) }).parse(await req.json());
  if (hasKannada(text)) throw new HttpError(400, "not_english", "Please enter English text here. For Kannada, use the other tab.");
  let kannada: string;
  let engine: string;
  if (env().TRANSLATION_PROVIDER === "indictrans2") {
    kannada = await translateEnglishToKannada(text);
    engine = "IndicTrans2 (English to Kannada)";
  } else {
    const out = await chatJson(
      z.object({ kannada: z.string().trim().min(1).max(1500) }),
      [
        { role: "system", content: 'You translate English into natural, simple Kannada (Kannada script) for a student. Reply with JSON only: {"kannada": "..."}. Do not add notes.' },
        { role: "user", content: text },
      ],
      "translate:en-kn",
    );
    kannada = out.kannada;
    engine = `${env().LLM_MODEL} (language model)`;
  }
  await logActivity(user._id, "translate");
  return { source: text, kannada, engine };
});
