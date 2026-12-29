import { z } from "zod";
import { limitOrThrow, route } from "@/lib/api";
import { synthesize } from "@/lib/providers/aiservice";
import { DEFAULT_TTS_VOICE, geminiSpeak, isTtsVoice, ttsAvailable, TTS_VOICES } from "@/lib/providers/gemini-tts";

/** Which natural voices this server can offer (the app hides the picker when there are none). */
export const GET = route({}, async () => ({ native: ttsAvailable(), voices: ttsAvailable() ? TTS_VOICES : [], defaultVoice: DEFAULT_TTS_VOICE }));

/**
 * English: Kokoro/Piper on the AI service. Kannada / Telugu / Hindi: Gemini voices (kn, te, hi are never sent to Kokoro).
 * On failure the client falls back to browser SpeechSynthesis (503 provider_unavailable).
 */
export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`tts:${user._id}`, 40, 60_000);
  const { text, lang, voice } = z.object({ text: z.string().trim().min(1).max(300), lang: z.enum(["en", "kn", "te", "hi"]).default("en"), voice: z.string().max(24).optional() }).parse(await req.json());
  const audio = lang === "en" ? await synthesize(text, lang, voice && /^a[fm]_[a-z]+$/.test(voice) ? voice : undefined) : await geminiSpeak(text, isTtsVoice(voice) ? voice : DEFAULT_TTS_VOICE);
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=86400" } });
});
