import { z } from "zod";
import { env } from "../env";
import { detectScript } from "../languages";
import { ProviderError, providerFetch } from "./http";

export type SpokenLang = "en" | "kn" | "te" | "hi" | "other";
export type Understood = { text: string; language: SpokenLang; confidence: "high" | "medium" | "low" };

const INSTRUCTION = `You are a speech-to-text engine for a language-learning app used by students in Karnataka and Andhra Pradesh.
Transcribe EXACTLY what the speaker said in the audio, word for word.
- Do NOT translate, correct grammar, paraphrase, or complete unfinished sentences. Keep grammar mistakes exactly as spoken.
- Write Kannada in Kannada script, Telugu in Telugu script, Hindi in Devanagari, English in Latin letters.
- If the speaker mixes languages, keep each word in its own language and script.
- If there is no clear human speech (silence, noise, music, breathing), return an empty text. Never invent words.
Reply with JSON only: {"text": string, "language": "en"|"kn"|"te"|"hi"|"other"} where language is the main language spoken.`;

const HINTS: Record<string, string> = { en: "English", kn: "Kannada", te: "Telugu", hi: "Hindi" };

const reply = z.object({
  text: z.string().catch(""),
  language: z.string().catch("other"),
});

const LANG_SET = new Set(["en", "kn", "te", "hi"]);

/** Turns the model's JSON answer into a safe result. A wrong self-reported language cannot beat the script of the text. */
export function parseUnderstanding(raw: string): Understood {
  let obj: unknown;
  try {
    obj = JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    const m = /\{[\s\S]*\}/.exec(raw);
    try {
      obj = m ? JSON.parse(m[0]) : null;
    } catch {
      obj = null;
    }
  }
  const r = reply.safeParse(obj);
  if (!r.success) return { text: "", language: "other", confidence: "low" };
  const text = r.data.text.replace(/\s+/g, " ").trim();
  if (!text) return { text: "", language: "other", confidence: "low" };
  const reported = r.data.language.toLowerCase().slice(0, 2);
  const script = detectScript(text);
  if (script) return { text, language: script, confidence: reported === script ? "high" : "medium" };
  // No Indic script: English if it has Latin letters, otherwise we cannot tell.
  const latin = /[A-Za-z]/.test(text);
  if (!latin) return { text, language: "other", confidence: "low" };
  // Romanised Kannada/Telugu/Hindi reported by the model is kept as reported but flagged medium.
  if (LANG_SET.has(reported) && reported !== "en") return { text, language: reported as SpokenLang, confidence: "medium" };
  return { text, language: "en", confidence: reported === "en" ? "high" : "medium" };
}

function endpoint() {
  const e = env();
  let origin: string;
  try {
    origin = new URL(e.LLM_BASE_URL).origin;
  } catch {
    origin = "";
  }
  if (origin !== "https://generativelanguage.googleapis.com" || !e.LLM_API_KEY) {
    throw new ProviderError("Speech understanding", "Voice chat needs a Google AI Studio key: set LLM_BASE_URL to the generativelanguage.googleapis.com URL and LLM_API_KEY in backend/.env.");
  }
  return { origin, keys: [e.LLM_API_KEY, e.LLM_API_KEY_2].filter((k): k is string => !!k && k.trim() !== "") };
}

/** Transcribes a short utterance and identifies its language with Gemini audio understanding. Audio is sent in memory only. */
export async function understandSpeech(audio: Buffer | Uint8Array, mime: string, hint?: "en" | "kn" | "te" | "hi"): Promise<Understood> {
  const { origin, keys } = endpoint();
  const e = env();
  const models = [...new Set([e.STT_MODEL, e.LLM_MODEL, e.LLM_FALLBACK_MODEL].filter(Boolean))];
  const data = Buffer.from(audio).toString("base64");
  const prompt = hint && HINTS[hint] ? `${INSTRUCTION}\nThe speaker is most likely speaking ${HINTS[hint]}, but trust the audio.` : INSTRUCTION;
  let lastErr: unknown;
  // Each model is tried on every key (a second key = a separate quota) before moving on to the next model.
  for (const [model, key] of models.flatMap((m) => keys.map((k) => [m, k] as const))) {
    try {
      const res = await providerFetch(`${origin}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        provider: "Speech understanding",
        task: "stt",
        hint: "Could not understand the audio. Please try again.",
        headers: { "x-goog-api-key": key },
        json: {
          contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data } }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0 },
        },
        timeoutMs: 30_000,
        retries: 1,
      });
      const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const raw = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      return parseUnderstanding(raw);
    } catch (err) {
      lastErr = err;
      const busy = err instanceof ProviderError && /status (429|5\d\d)|timeout|abort|fetch failed/i.test(String((err.cause as Error)?.message ?? err.cause ?? ""));
      if (!busy) throw err;
    }
  }
  throw lastErr;
}
