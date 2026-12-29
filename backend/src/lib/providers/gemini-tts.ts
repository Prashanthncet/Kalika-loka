import { createHash } from "node:crypto";
import { env } from "../env";
import { ProviderError, providerFetch } from "./http";

/**
 * Natural Kannada / Telugu / Hindi voices (including sentences that mix in English words) from Gemini text-to-speech.
 * Browsers rarely ship Kannada or Telugu voices, so this is what makes the classroom teacher sound like a person.
 * Output is a small WAV (24 kHz, mono) that the browser plays with <audio>.
 */

export type TtsVoice = { id: string; label: string; style: string; gender: "woman" | "man" };
/** The voices we offer. The route only accepts these names. */
export const TTS_VOICES: TtsVoice[] = [
  { id: "Kore", label: "Kore", style: "Clear and firm", gender: "woman" },
  { id: "Sulafat", label: "Sulafat", style: "Warm and friendly", gender: "woman" },
  { id: "Aoede", label: "Aoede", style: "Light and breezy", gender: "woman" },
  { id: "Leda", label: "Leda", style: "Young and bright", gender: "woman" },
  { id: "Charon", label: "Charon", style: "Calm and informative", gender: "man" },
  { id: "Orus", label: "Orus", style: "Steady and firm", gender: "man" },
  { id: "Puck", label: "Puck", style: "Upbeat and lively", gender: "man" },
];
export const DEFAULT_TTS_VOICE = "Kore";
export const isTtsVoice = (v: unknown): v is string => typeof v === "string" && TTS_VOICES.some((x) => x.id === v);

/** Gemini returns raw 16-bit little-endian PCM; wrap it so any browser can play it. */
export function pcmToWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(sampleRate, 24);
  h.writeUInt32LE(sampleRate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export function ttsAvailable(): boolean {
  const e = env();
  try {
    return new URL(e.LLM_BASE_URL).origin === "https://generativelanguage.googleapis.com" && !!e.LLM_API_KEY;
  } catch {
    return false;
  }
}

// A voice that was just asked for is usually asked for again (replay, preview): keep the last clips in memory.
// Limited by size, not by count: the server has little memory and one clip can be over a megabyte.
const CACHE_MAX_BYTES = 16 * 1024 * 1024;
const cache = new Map<string, Buffer>();
let cacheBytes = 0;
function remember(id: string, wav: Buffer) {
  if (wav.length > CACHE_MAX_BYTES) return;
  cacheBytes += wav.length - (cache.get(id)?.length ?? 0);
  cache.set(id, wav);
  for (const [oldest, clip] of cache) {
    if (cacheBytes <= CACHE_MAX_BYTES) break;
    cache.delete(oldest);
    cacheBytes -= clip.length;
  }
}
const inflight = new Map<string, Promise<Buffer>>();
// A model/key pair that answered "busy" is skipped for a while instead of making every request wait for it.
const cooldown = new Map<string, number>();

export function resetTtsState() {
  cache.clear();
  cacheBytes = 0;
  inflight.clear();
  cooldown.clear();
}

const cacheKey = (text: string, voice: string) => createHash("sha1").update(`${voice}\n${text}`).digest("hex");

/** Speaks `text` (any mix of Kannada/Telugu/Hindi and English) and returns a WAV. Text is sent as is: a style instruction would be read aloud. */
export function geminiSpeak(text: string, voice: string = DEFAULT_TTS_VOICE): Promise<Buffer> {
  const id = cacheKey(text, voice);
  const hit = cache.get(id);
  if (hit) {
    cache.delete(id);
    cache.set(id, hit); // most recently used last
    return Promise.resolve(hit);
  }
  const running = inflight.get(id);
  if (running) return running;
  const p = synth(text, voice)
    .then((wav) => {
      remember(id, wav);
      return wav;
    })
    .finally(() => inflight.delete(id));
  inflight.set(id, p);
  return p;
}

async function synth(text: string, voice: string): Promise<Buffer> {
  const e = env();
  if (!ttsAvailable()) throw new ProviderError("Text-to-speech service", "Natural voices need a Google AI Studio key in backend/.env. Browser speech will be used instead.");
  const origin = new URL(e.LLM_BASE_URL).origin;
  const keys = [e.LLM_API_KEY, e.LLM_API_KEY_2].filter((k): k is string => !!k && k.trim() !== "");
  const models = [...new Set([e.TTS_MODEL, "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview"].filter(Boolean))];
  let lastErr: unknown;
  for (const [model, key, i] of models.flatMap((m) => keys.map((k, n) => [m, k, n] as const))) {
    const slot = `${model}#${i}`;
    if ((cooldown.get(slot) ?? 0) > Date.now()) continue;
    try {
      const res = await providerFetch(`${origin}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        provider: "Text-to-speech service",
        task: "tts",
        hint: "Browser speech will be used instead.",
        headers: { "x-goog-api-key": key },
        json: {
          contents: [{ parts: [{ text }] }],
          generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
        },
        timeoutMs: 40_000,
        retries: 0,
      });
      const body = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
      const b64 = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
      if (!b64) throw new ProviderError("Text-to-speech service", "The voice returned no audio. Browser speech will be used instead.");
      return pcmToWav(Buffer.from(b64, "base64"));
    } catch (err) {
      lastErr = err;
      const why = String((err instanceof ProviderError ? ((err.cause as Error)?.message ?? err.cause) : (err as Error)?.message) ?? "");
      if (/status 429/i.test(why)) cooldown.set(slot, Date.now() + 60_000);
      else if (/status 5\d\d|timeout|abort|fetch failed/i.test(why)) cooldown.set(slot, Date.now() + 30_000);
      else if (!(err instanceof ProviderError) || /status 4\d\d/i.test(why)) {
        // a rejected request (bad voice, bad text) will not work on another model either
        if (!/status (401|403|404)/i.test(why)) throw err;
      }
    }
  }
  throw lastErr ?? new ProviderError("Text-to-speech service", "No voice is available right now. Browser speech will be used instead.");
}
