"use client";
import { useCallback, useRef, useState } from "react";
import { ApiError, isGatewayError, WAKING_MESSAGE } from "./client";

/**
 * Client for the backend's NDJSON streams (backend/src/lib/providers/stream.ts).
 *   const s = useStream<MyShape>();
 *   await s.start("/talk/turn", { text });
 *   s.text     raw text so far           (good for streamText endpoints)
 *   s.partial  best-effort parse of the JSON so far (render s.partial?.reply while it streams)
 *   s.data     final validated object when done
 */
export function useStream<T = Record<string, unknown>>() {
  const [text, setText] = useState("");
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (path: string, body?: unknown): Promise<T | null> => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setText("");
    setData(null);
    setError(null);
    setStreaming(true);
    let raw = "";
    let final: T | null = null;
    try {
      const res = await fetch(`/api/v1${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets the guest session
        if (res.status === 401) window.location.href = "/session/reset";
        if (isGatewayError(res.status, j)) throw new ApiError(res.status, "waking", WAKING_MESSAGE);
        throw new ApiError(res.status, j?.error?.code ?? "error", j?.error?.message ?? "Something went wrong.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const ln = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!ln) continue;
          const ev = JSON.parse(ln) as { t: string; v?: string; data?: T; code?: string; message?: string };
          if (ev.t === "delta" && ev.v) {
            raw += ev.v;
            setText(raw);
          } else if (ev.t === "done") {
            final = ev.data ?? null;
            setData(final);
          } else if (ev.t === "error") {
            throw new ApiError(503, ev.code ?? "error", ev.message ?? "Something went wrong.");
          }
        }
      }
      return final;
    } catch (e) {
      if ((e as Error).name === "AbortError") return null;
      setError(e instanceof ApiError ? e : new ApiError(0, "network", "Network problem. Check your connection and try again."));
      return null;
    } finally {
      setStreaming(false);
    }
  }, []);

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const reset = useCallback(() => {
    abortRef.current?.abort();
    setText("");
    setData(null);
    setError(null);
  }, []);

  return { start, stop, reset, text, partial: parsePartialJson<Partial<T>>(text), data, error, streaming };
}

/**
 * Parse an incomplete JSON document by closing what is open. Returns null when nothing usable yet.
 * '{"reply":"Hello the' -> { reply: "Hello the" }
 */
export function parsePartialJson<T = unknown>(src: string): T | null {
  const s = src.trim();
  if (!s.startsWith("{") && !s.startsWith("[")) return null;
  try {
    return JSON.parse(s) as T;
  } catch {
    /* fall through */
  }
  const stack: string[] = [];
  let inStr = false;
  let esc = false;
  let out = "";
  for (const ch of s) {
    out += ch;
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    else if (ch === "}" || ch === "]") stack.pop();
  }
  let fixed = out;
  if (esc) fixed = fixed.slice(0, -1);
  if (inStr) fixed += '"';
  // drop a dangling key or comma: {"a":"x","b  ->  {"a":"x"
  fixed = fixed.replace(/,\s*"[^"]*"?\s*:?\s*$/, "").replace(/,\s*$/, "").replace(/:\s*$/, ': null');
  fixed += stack.reverse().join("");
  try {
    return JSON.parse(fixed) as T;
  } catch {
    return null;
  }
}
