import { env } from "../env";
import { providerFetch } from "./http";

const hdr = () => (env().AI_SERVICE_TOKEN ? { "X-Service-Token": env().AI_SERVICE_TOKEN as string } : undefined);
const HINT = "Start the Python AI service (backend/ai-service, see docs/SETUP.md).";

async function indictrans(text: string, src: string, tgt: string): Promise<string> {
  const res = await providerFetch(`${env().AI_SERVICE_URL}/translate`, {
    provider: "IndicTrans2 service",
    task: "translate",
    hint: HINT,
    json: { text, src, tgt },
    headers: hdr(),
    timeoutMs: 60_000,
    retries: 0,
  });
  return ((await res.json()) as { translation: string }).translation;
}

/** Translation adapter: AI4Bharat IndicTrans2 behind the Python service. Returns a faithful draft only. */
export const translateToEnglish = (text: string, indicCode: string) => indictrans(text, indicCode, "eng_Latn");
export const translateKannadaToEnglish = (text: string) => indictrans(text, "kan_Knda", "eng_Latn");
export const translateFromEnglish = (text: string, indicCode: string) => indictrans(text, "eng_Latn", indicCode);

/** Speech-to-text adapter: faster-whisper behind the Python service. Audio is forwarded and never stored. */
export async function transcribe(audio: Blob, filename: string, language: "en" | "kn" | "te" | "hi") {
  const form = new FormData();
  form.set("file", audio, filename);
  form.set("language", language);
  const res = await providerFetch(`${env().AI_SERVICE_URL}/transcribe`, {
    provider: "Speech recognition service",
    task: "transcribe",
    hint: HINT,
    form,
    headers: hdr(),
    timeoutMs: 90_000,
    retries: 0,
  });
  return (await res.json()) as { text: string; language: string; duration: number; confidence: number | null };
}

/** Text-to-speech adapter: Kokoro (Piper fallback) behind the Python service. Clients fall back to browser SpeechSynthesis on failure. */
export async function synthesize(text: string, lang: "en" | "kn" | "te" | "hi", voice?: string): Promise<ArrayBuffer> {
  const res = await providerFetch(`${env().AI_SERVICE_URL}/tts`, {
    provider: "Text-to-speech service",
    task: "tts",
    hint: "Browser speech will be used instead.",
    json: { text, lang, voice },
    headers: hdr(),
    timeoutMs: 30_000,
    retries: 0,
  });
  return res.arrayBuffer();
}

export async function aiServiceHealth() {
  const res = await fetch(`${env().AI_SERVICE_URL}/health`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
  return (await res.json()) as Record<string, unknown>;
}
