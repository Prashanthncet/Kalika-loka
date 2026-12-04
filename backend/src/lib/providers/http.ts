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
        continue;
      }
      if (!res.ok) throw new ProviderError(o.provider, o.hint, `status ${res.status}`);
      return res;
    } catch (e) {
      if (e instanceof ProviderError) throw e;
      void track(o, "error", Date.now() - t0);
      last = e;
    }
  }
  throw new ProviderError(o.provider, o.hint, last);
}

async function track(o: Opts, status: string, latencyMs: number) {
  try {
    await connectDb();
    await ProviderUsage.create({ provider: o.provider, task: o.task, status, latencyMs });
  } catch {
    /* usage tracking must never break a request */
  }
}
