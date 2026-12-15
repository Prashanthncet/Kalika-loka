import { HttpError, limitOrThrow, route } from "@/lib/api";
import { transcribe } from "@/lib/providers/aiservice";
import { requireFlag } from "@/lib/services";

const MAX_BYTES = 5 * 1024 * 1024;
const MIME = ["audio/webm", "audio/ogg", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4", "audio/x-m4a"];

/**
 * Upload short audio -> transcript. Audio is forwarded to the speech service in memory and is never persisted
 * (PRD §13: delete raw audio by default). Requires explicit microphone/audio-processing consent.
 */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("speech");
  limitOrThrow(`stt:${user._id}`, 20, 60_000);
  if (!user.audioConsent) throw new HttpError(403, "consent_required", "Please accept audio processing in the microphone prompt first.");
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES + 4096) throw new HttpError(413, "audio_too_large", "Recording is too long. Keep it under about a minute.");
  const form = await req.formData();
  const file = form.get("audio");
  if (!(file instanceof Blob)) throw new HttpError(400, "no_audio", "No audio uploaded.");
  const type = file.type.split(";")[0];
  if (!MIME.includes(type)) throw new HttpError(415, "bad_audio_type", "Unsupported audio format.");
  if (file.size === 0 || file.size > MAX_BYTES) throw new HttpError(413, "audio_size", "Recording is empty or too long.");
  const l = form.get("language");
  const lang = l === "kn" || l === "te" || l === "hi" ? l : "en";
  const out = await transcribe(file, `rec.${type.split("/")[1] ?? "webm"}`, lang);
  return { transcript: out.text, language: out.language, durationSec: out.duration, confidence: out.confidence };
});
