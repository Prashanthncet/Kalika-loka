import { z } from "zod";
import { limitOrThrow, route } from "@/lib/api";
import { synthesize } from "@/lib/providers/aiservice";

/** Kokoro/Piper TTS. On failure the client falls back to browser SpeechSynthesis (503 provider_unavailable). */
export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`tts:${user._id}`, 40, 60_000);
  const { text, lang, voice } = z.object({ text: z.string().trim().min(1).max(300), lang: z.enum(["en", "kn", "te", "hi"]).default("en"), voice: z.string().regex(/^a[fm]_[a-z]+$/).optional() }).parse(await req.json());
  const audio = await synthesize(text, lang, voice);
  return new Response(audio, { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=3600" } });
});
