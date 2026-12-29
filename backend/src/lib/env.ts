import { z } from "zod";

const schema = z.object({
  MONGODB_URI: z.string().min(1),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  NODE_ENV: z.string().default("development"),
  // Tutor LLM. "openai" = any OpenAI-compatible hosted API (Groq, OpenRouter, Together, Mistral, ...); "ollama" = local.
  LLM_PROVIDER: z.enum(["openai", "ollama"]).default("openai"),
  LLM_BASE_URL: z.string().default("https://api.groq.com/openai/v1"),
  LLM_API_KEY: z.string().optional(),
  /** Optional second key (ideally from a different Google project = separate free quota), tried when the first is rate-limited. */
  LLM_API_KEY_2: z.string().optional(),
  /** "1": translate Kannada/Telugu to English first (needed by small models). "0": the tutor model reads it directly (faster: one call). */
  TALK_PRETRANSLATE: z.enum(["0", "1"]).default("1"),
  LLM_MODEL: z.string().default("llama-3.3-70b-versatile"),
  /** Tried automatically when LLM_MODEL is busy (429/5xx). Empty = no fallback. */
  LLM_FALLBACK_MODEL: z.string().default(""),
  /** Gemini model that transcribes + identifies the language of spoken audio (falls back to LLM_MODEL, then LLM_FALLBACK_MODEL). */
  STT_MODEL: z.string().default("gemini-3.1-flash-lite"),
  // Natural Kannada/Telugu/Hindi voices (Gemini text-to-speech); the next models are tried when one is busy.
  TTS_MODEL: z.string().default("gemini-3.8-flash-tts"),
  OLLAMA_URL: z.string().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().default("qwen3:4b-instruct"),
  // Hybrid Qwen3 tags (qwen3:4b, qwen3:8b) think before answering; set true to send think:false (Ollama API docs). Not needed for *-instruct tags.
  OLLAMA_DISABLE_THINKING: z.enum(["true", "false"]).default("false"),
  OLLAMA_NUM_CTX: z.coerce.number().int().min(1024).default(4096),
  /** How long Ollama keeps the model in memory between requests (avoids a 10-20 s reload on CPU). */
  OLLAMA_KEEP_ALIVE: z.string().default("30m"),
  /** Local embedding model for the document library (ollama pull nomic-embed-text). */
  OLLAMA_EMBED_MODEL: z.string().default("nomic-embed-text"),
  /** Embedding model when LLM_PROVIDER=openai (any OpenAI-compatible /embeddings endpoint). */
  LLM_EMBED_MODEL: z.string().default("text-embedding-3-small"),
  /** Empty = grammar grounding off (the LLM still corrects). Set to a self-hosted LanguageTool server to enable. */
  LANGUAGETOOL_URL: z.string().default(""),
  AI_SERVICE_URL: z.string().default("http://127.0.0.1:8000"),
  AI_SERVICE_TOKEN: z.string().optional(),
  /** llm (hosted model, no local install) or indictrans2 (self-hosted Python service, better Kannada) */
  TRANSLATION_PROVIDER: z.enum(["indictrans2", "llm"]).default("llm"),
});

let cached: z.infer<typeof schema> | undefined;

/** Validated server-side env. Throws a clear error when misconfigured. */
export function env() {
  // In development re-read the environment every call, so editing backend/.env takes effect without a restart.
  if (process.env.NODE_ENV !== "production") return schema.parse(process.env);
  cached ??= schema.parse(process.env);
  return cached;
}
