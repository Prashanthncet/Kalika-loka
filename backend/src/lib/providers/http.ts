import { connectDb } from "../db";
import { ProviderUsage } from "../models/content";

export class ProviderError extends Error {
  constructor(
    public provider: string,
    public hint: string,
    public cause?: unknown,
  ) {
    super(`${provider} unavailable`);
  }
}

type Opts = {
  provider: string;
  task: string;
  hint: string;
  method?: "GET" | "POST";
  json?: unknown;
  form?: FormData;
  urlencoded?: Record<string, string>;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  raw?: boolean;
};

/** A clear reason for the person reading the error, instead of one hint for every failure. */
export function statusHint(status: number, fallback: string) {
  if (status === 401 || status === 403) return "The API key was rejected. Check LLM_API_KEY in backend/.env.";
  if (status === 404) return "The model name was not found. Check LLM_MODEL in backend/.env.";
  if (status === 429) return "The model's rate limit was reached. Wait about a minute and try again.";
  if (status >= 500) return "The model service is busy right now. Please try again in a moment.";
  return fallback;
}

/** fetch with timeout, retry on network errors/5xx, usage tracking. Never logs bodies. */
export async function providerFetch(url: string, o: Opts): Promise<Response> {
  const attempts = (o.retries ?? 1) + 1;
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    const t0 = Date.now();
    try {
      const res = await fetch(url, {
        method: o.method ?? "POST",
        headers: { ...(o.json ? { "Content-Type": "application/json" } : {}), ...o.headers },
        body: o.form ?? (o.urlencoded ? new URLSearchParams(o.urlencoded) : o.json ? JSON.stringify(o.json) : undefined),
        signal: AbortSignal.timeout(o.timeoutMs ?? 30_000),
        cache: "no-store",
      });
      void track(o, res.ok ? "ok" : "error", Date.now() - t0);
      if (res.status >= 500 || res.status === 503) {
        last = new Error(`status ${res.status}`);
        if (i < attempts - 1) await new Promise((r) => setTimeout(r, 600 * (i + 1)));
        continue;
      }
      if (!res.ok) throw new ProviderError(o.provider, statusHint(res.status, o.hint), `status ${res.status}`);
      return res;
    } catch (e) {
      if (e instanceof ProviderError) throw e;
      void track(o, "error", Date.now() - t0);
      last = e;
    }
  }
  const m = /status (\d+)/.exec(String((last as Error)?.message ?? ""));
  throw new ProviderError(o.provider, m ? statusHint(Number(m[1]), o.hint) : o.hint, last);
}

async function track(o: Opts, status: string, latencyMs: number) {
  try {
    await connectDb();
    await ProviderUsage.create({ provider: o.provider, task: o.task, status, latencyMs });
  } catch {
    /* usage tracking must never break a request */
  }
}
