import { z } from "zod";
import { env } from "../env";
import { ProviderError, providerFetch } from "./http";
import { chat, type ChatMsg, LlmOutputError, withFallback } from "./llm";

/**
 * Streaming for a slow local model. A 4B model on a laptop CPU writes ~7 tokens/s, so a reply takes
 * 20-40 s; streaming shows words as they are written instead of a spinner.
 *
 * Wire format (NDJSON, one event per line):
 *   {"t":"delta","v":"<text>"}         raw model text as it arrives
 *   {"t":"done","data":{...}}           final validated object (streamJson) or {text} (streamText), plus extras
 *   {"t":"error","code":"...","message":"..."}
 * The client hook `useStream` (frontend/src/lib/stream.ts) parses partial JSON while it streams.
 */

type StreamOpts = { json?: boolean; temperature?: number; maxTokens?: number; /** OpenAI-compatible reasoning budget (Gemini counts hidden thinking against maxTokens). */ reasoningEffort?: "minimal" | "low" | "medium" | "high" };

/** Yields text pieces from the configured engine. */
export async function* chatStreamRaw(messages: ChatMsg[], task: string, o: StreamOpts = {}): AsyncGenerator<string> {
  const e = env();
  const temperature = o.temperature ?? 0.4;
  const maxTokens = o.maxTokens ?? 700;
  let res: Response;
  if (e.LLM_PROVIDER === "ollama") {
    res = await providerFetch(`${e.OLLAMA_URL}/api/chat`, {
      provider: "Ollama",
      task,
      hint: `Start Ollama and pull the model: ollama pull ${e.OLLAMA_MODEL}`,
      json: {
        model: e.OLLAMA_MODEL,
        messages,
        stream: true,
        keep_alive: e.OLLAMA_KEEP_ALIVE,
        ...(o.json ? { format: "json" } : {}),
        ...(e.OLLAMA_DISABLE_THINKING === "true" ? { think: false } : {}),
        options: { temperature, num_ctx: e.OLLAMA_NUM_CTX, num_predict: maxTokens },
      },
      timeoutMs: 240_000,
      retries: 0,
    });
  } else {
    const hint = "Set LLM_API_KEY (and LLM_MODEL) in backend/.env.";
    if (!e.LLM_API_KEY) throw new ProviderError("Language model", hint);
    res = await withFallback((model, key) =>
      providerFetch(`${e.LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
        provider: "Language model",
        task,
        hint,
        headers: { Authorization: `Bearer ${key || e.LLM_API_KEY}` },
        json: { model, messages, temperature, max_tokens: maxTokens, stream: true, ...(o.reasoningEffort ? { reasoning_effort: o.reasoningEffort } : {}), ...(o.json ? { response_format: { type: "json_object" } } : {}) },
        timeoutMs: 45_000, // the fast model answers in seconds; a stalled attempt moves on to the backup key or model
        retries: 0, // withFallback already moves on to the next model or key; repeat retries here only add minutes
      }),
    );
  }
  if (!res.body) throw new ProviderError(e.LLM_PROVIDER === "ollama" ? "Ollama" : "Language model", "Empty stream.");
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      if (e.LLM_PROVIDER === "ollama") {
        const j = JSON.parse(line) as { message?: { content?: string }; done?: boolean };
        if (j.message?.content) yield j.message.content;
      } else if (line.startsWith("data:")) {
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") return;
        const j = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
        const piece = j.choices?.[0]?.delta?.content;
        if (piece) yield piece;
      }
    }
  }
}

/** Longest a streamed response may stay open before it ends with an error event. */
export const STREAM_DEADLINE_MS = 90_000;

const enc = new TextEncoder();
const line = (o: unknown) => enc.encode(JSON.stringify(o) + "\n");

function errorEvent(err: unknown) {
  if (err instanceof ProviderError) return { t: "error", code: "provider_unavailable", message: `${err.provider} is unavailable. ${err.hint}` };
  if (err instanceof LlmOutputError) return { t: "error", code: "bad_model_output", message: "The tutor could not produce a clear answer this time. Please try again." };
  console.error("[stream]", err instanceof Error ? err.message : "unknown error");
  return { t: "error", code: "internal_error", message: "Something went wrong. Please try again." };
}

/**
 * NDJSON response. Sends {"t":"ping"} at once and after every 10 s of silence: the frontend reaches the API
 * through a Next rewrite proxy that drops a connection after a quiet spell, and a CPU model queued behind
 * another request can be silent for longer than that. `useStream` ignores events it does not know.
 */
function ndjson(run: (send: (o: unknown) => void) => Promise<void>) {
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let last = Date.now();
      let open = true;
      const send = (o: unknown) => {
        if (!open) return;
        last = Date.now();
        try {
          controller.enqueue(line(o));
        } catch {
          open = false;
        }
      };
      send({ t: "ping" });
      const timer = setInterval(() => {
        if (Date.now() - last >= 10_000) send({ t: "ping" });
      }, 1_000);
      // Hard ceiling: withFallback (models x keys) x providerFetch retries x 120 s timeouts could otherwise keep
      // the client waiting for many minutes behind pings. Always end with an error event instead.
      let deadline: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          run(send),
          new Promise<never>((_, reject) => {
            deadline = setTimeout(() => reject(new ProviderError("Language model", "The model took too long to answer. Please try again in a moment.", "timeout")), STREAM_DEADLINE_MS);
          }),
        ]);
      } catch (err) {
        send(errorEvent(err));
      } finally {
        clearTimeout(deadline);
        clearInterval(timer);
        open = false;
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

/** Same wire format with no model call: a ping, then the final object at once (instant retries, no rate limit). */
export function streamDone(data: Record<string, unknown>) {
  return ndjson(async (send) => {
    send({ t: "done", data });
  });
}

/** Stream a JSON object; validate at the end (one repair retry); `onDone` may persist and add extra fields. */
export function streamJson<T>(schema: z.ZodType<T>, messages: ChatMsg[], task: string, onDone?: (data: T) => Promise<Record<string, unknown> | void>, o: Omit<StreamOpts, "json"> = {}) {
  return ndjson(async (send) => {
    let raw = "";
    for await (const piece of chatStreamRaw(messages, task, { ...o, json: true })) {
      raw += piece;
      send({ t: "delta", v: piece });
    }
    let data: T;
    const first = tryParse(schema, raw);
    if (first.ok) data = first.data;
    else {
      const repaired = await chat(
        [...messages, { role: "assistant", content: raw }, { role: "user", content: `Your JSON was invalid (${first.error}). Reply again with ONLY the corrected JSON object.` }],
        `${task}:repair`,
      );
      const second = tryParse(schema, repaired);
      if (!second.ok) throw new LlmOutputError(second.error);
      data = second.data;
    }
    const extra = (await onDone?.(data)) ?? {};
    send({ t: "done", data: { ...data, ...extra } });
  });
}

/** Stream plain text (explanations, classroom speech, document answers). */
export function streamText(messages: ChatMsg[], task: string, onDone?: (text: string) => Promise<Record<string, unknown> | void>, o: Omit<StreamOpts, "json"> = {}) {
  return ndjson(async (send) => {
    let text = "";
    for await (const piece of chatStreamRaw(messages, task, o)) {
      text += piece;
      send({ t: "delta", v: piece });
    }
    const extra = (await onDone?.(text.trim())) ?? {};
    send({ t: "done", data: { text: text.trim(), ...extra } });
  });
}

function tryParse<T>(schema: z.ZodType<T>, raw: string): { ok: true; data: T } | { ok: false; error: string } {
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  } catch {
    return { ok: false, error: "output was not valid JSON" };
  }
}
