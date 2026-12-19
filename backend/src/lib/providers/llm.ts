import { z } from "zod";
import { env } from "../env";
import { ProviderError, providerFetch } from "./http";

export type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

export class LlmOutputError extends Error {}

/** Model name used in status messages. */
export const llmLabel = () => (env().LLM_PROVIDER === "ollama" ? "Ollama" : "Language model");

/** model|key pairs that just failed busy: skipped until the time stored here, so later requests go straight to one that works. */
const cooling = new Map<string, number>();
const pairId = (m: string, k: string) => `${m}|${k.slice(-6)}`;
export const resetCooldowns = () => cooling.clear();

/**
 * Runs `call` with LLM_MODEL and LLM_API_KEY. If that is busy or rate-limited it tries, in order: the same model on
 * LLM_API_KEY_2 (a separate quota), then LLM_FALLBACK_MODEL on each key. Stops at the first non-busy error.
 * A pair that answered 429 is skipped for 60 s and one that timed out or answered 5xx for 30 s (unless every pair is cooling).
 */
export async function withFallback<T>(call: (model: string, key: string) => Promise<T>): Promise<T> {
  const e = env();
  const keys = [e.LLM_API_KEY, e.LLM_API_KEY_2].filter((k): k is string => !!k && k.trim() !== "");
  const models = [e.LLM_MODEL, ...(e.LLM_FALLBACK_MODEL && e.LLM_FALLBACK_MODEL !== e.LLM_MODEL ? [e.LLM_FALLBACK_MODEL] : [])];
  const all = models.flatMap((m) => keys.map((k) => [m, k] as const));
  if (!all.length) return call(e.LLM_MODEL, "");
  const now = Date.now();
  const ready = all.filter(([m, k]) => (cooling.get(pairId(m, k)) ?? 0) <= now);
  const attempts = ready.length ? ready : all;
  let last: unknown;
  for (const [m, k] of attempts) {
    try {
      const out = await call(m, k);
      cooling.delete(pairId(m, k));
      return out;
    } catch (err) {
      last = err;
      const msg = String((err as { cause?: Error })?.cause?.message ?? (err as { cause?: unknown })?.cause ?? "");
      const busy = err instanceof ProviderError && /status (429|5\d\d)|timeout|fetch failed/i.test(msg);
      if (!busy) throw err;
      cooling.set(pairId(m, k), Date.now() + (/status 429/.test(msg) ? 60_000 : 30_000));
    }
  }
  throw last;
}

/** TutorLLM adapter. Callers only see chatJson(); the engine (hosted OpenAI-compatible API or local Ollama) is chosen by env. */
export async function chat(messages: ChatMsg[], task: string): Promise<string> {
  const e = env();
  if (e.LLM_PROVIDER === "ollama") {
    const res = await providerFetch(`${e.OLLAMA_URL}/api/chat`, {
      provider: "Ollama",
      task,
      hint: `Start Ollama and pull the model: ollama pull ${e.OLLAMA_MODEL}`,
      json: {
        model: e.OLLAMA_MODEL,
        messages,
        stream: false,
        format: "json",
        keep_alive: e.OLLAMA_KEEP_ALIVE,
        ...(e.OLLAMA_DISABLE_THINKING === "true" ? { think: false } : {}),
        // Qwen3 README: Ollama's defaults (num_ctx 2048, unbounded num_predict) cause trouble, so set both.
        options: { temperature: 0.3, num_ctx: e.OLLAMA_NUM_CTX, num_predict: 1024 },
      },
      timeoutMs: 120_000,
      retries: 1,
    });
    const data = (await res.json()) as { message?: { content?: string } };
    if (!data.message?.content) throw new ProviderError("Ollama", "Empty response from model.");
    return data.message.content;
  }
  const hint = "Set LLM_API_KEY (and LLM_MODEL) in backend/.env. A free key works; if you just hit a rate limit, wait a minute and retry.";
  if (!e.LLM_API_KEY) throw new ProviderError("Language model", hint);
  const res = await withFallback((model, key) =>
    providerFetch(`${e.LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
      provider: "Language model",
      task,
      hint,
      headers: { Authorization: `Bearer ${key || e.LLM_API_KEY}` },
      json: { model, messages, temperature: 0.3, max_tokens: 1024, response_format: { type: "json_object" } },
      timeoutMs: 30_000, // fast model: give up on a stalled attempt and try the backup
      retries: 0, // withFallback moves on to the backup key or model instead of repeating a stalled call
    }),
  );
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new ProviderError("Language model", "Empty response from model.");
  return content;
}

function parse<T>(schema: z.ZodType<T>, raw: string): { ok: true; data: T } | { ok: false; error: string } {
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  } catch {
    return { ok: false, error: "output was not valid JSON" };
  }
}

/** Structured output: validate with Zod, retry once with a repair prompt, then throw LlmOutputError. */
export async function chatJson<T>(schema: z.ZodType<T>, messages: ChatMsg[], task: string): Promise<T> {
  const first = await chat(messages, task);
  const a = parse(schema, first);
  if (a.ok) return a.data;
  const repaired = await chat(
    [
      ...messages,
      { role: "assistant", content: first },
      { role: "user", content: `Your JSON was invalid (${a.error}). Reply again with ONLY the corrected JSON object matching the required shape.` },
    ],
    `${task}:repair`,
  );
  const b = parse(schema, repaired);
  if (b.ok) return b.data;
  throw new LlmOutputError(b.error);
}
