import { HttpError, limitOrThrow, route } from "@/lib/api";
import { understandSpeech } from "@/lib/providers/gemini-audio";
import { requireFlag } from "@/lib/services";

const MAX_BYTES = 2.5 * 1024 * 1024;
const MIME = ["audio/wav", "audio/x-wav", "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "audio/aac"];

/**
 * One spoken utterance -> { text, language }. The language is detected from the audio (nobody picks it).
 * Audio is handled in memory only: never stored, never logged. Requires audio consent.
 */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("speech");
  limitOrThrow(`stu:${user._id}`, 30, 60_000);
  if (!user.audioConsent) throw new HttpError(403, "consent_required", "Please accept audio processing in the microphone prompt first.");
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES + 8192) throw new HttpError(413, "audio_too_large", "Recording is too long. Keep each sentence short.");
  const form = await req.formData();
  const file = form.get("audio");
  if (!(file instanceof Blob)) throw new HttpError(400, "no_audio", "No audio uploaded.");
  const type = file.type.split(";")[0].trim().toLowerCase();
  if (!MIME.includes(type)) throw new HttpError(415, "bad_audio_type", "Unsupported audio format.");
  if (file.size === 0 || file.size > MAX_BYTES) throw new HttpError(413, "audio_size", "Recording is empty or too long.");
  const h = form.get("hint");
  const hint = h === "en" || h === "kn" || h === "te" || h === "hi" ? h : undefined;
  const out = await understandSpeech(new Uint8Array(await file.arrayBuffer()), type, hint);
  return { text: out.text, language: out.language, confidence: out.confidence };
});
