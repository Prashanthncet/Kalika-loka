"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export const WAKING_MESSAGE = "The server is waking up. Try again in a moment.";
/** Fired on window with detail true/false while a request is waiting for the server (see WakingNotice). */
export const WAKING_EVENT = "al:waking";

/** A gateway answering instead of our API (host asleep or restarting): a 5xx without our error shape. */
export const isGatewayError = (status: number, data: unknown) => status >= 500 && !(data as { error?: unknown } | null)?.error;

/** Seconds between retries of a read: a little over a minute in all, about the time a sleeping host takes to wake. */
const RETRY_AFTER = [2, 3, 5, 8, 10, 10, 12, 15];
let waiting = 0;
const announce = (change: 1 | -1) => {
  waiting += change;
  window.dispatchEvent(new CustomEvent(WAKING_EVENT, { detail: waiting > 0 }));
};

const pause = (ms: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(signal.reason);
    });
  });

export async function api<T = unknown>(path: string, init?: Omit<RequestInit, "body"> & { json?: unknown; form?: FormData }): Promise<T> {
  // Only reads are repeated. Repeating a write could record practice twice or pay for a second AI reply.
  const isRead = (init?.method ?? "GET").toUpperCase() === "GET";
  let res: Response | null = null;
  let data: any = null;
  let announced = false;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        res = await fetch(`/api/v1${path}`, {
          ...init,
          headers: init?.json !== undefined ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
          body: init?.form ?? (init?.json !== undefined ? JSON.stringify(init.json) : undefined),
        });
        data = await res.json().catch(() => null);
      } catch (e) {
        if (init?.signal?.aborted) throw e;
        res = null;
      }
      const down = !res || isGatewayError(res.status, data) || data?.error?.code === "db_unavailable";
      if (!down || !isRead || attempt >= RETRY_AFTER.length) break;
      if (!announced && attempt >= 1) {
        announced = true;
        announce(1);
      }
      await pause(RETRY_AFTER[attempt] * 1000, init?.signal);
    }
  } finally {
    if (announced) announce(-1);
  }
  if (!res) throw new ApiError(0, "network", "Network problem. Check your connection and try again.");
  if (isGatewayError(res.status, data)) throw new ApiError(res.status, "waking", WAKING_MESSAGE);
  if (!res.ok) {
    if (res.status === 401) window.location.href = window.location.pathname.startsWith("/admin") ? "/admin/login" : "/session/reset";
    throw new ApiError(res.status, data?.error?.code ?? "error", data?.error?.message ?? "Something went wrong.", data?.error?.details);
  }
  return data as T;
}

/** Fetch-on-mount hook with loading/error/reload. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(!!path);
  const running = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
    running.current?.abort(); // a newer load (or leaving the page) ends the retries of the older one
    if (!path) return setLoading(false);
    const ctrl = (running.current = new AbortController());
    setLoading(true);
    setError(null);
    try {
      const got = await api<T>(path, { signal: ctrl.signal });
      if (!ctrl.signal.aborted) setData(got);
    } catch (e) {
      if (!ctrl.signal.aborted) setError(e as ApiError);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return () => running.current?.abort();
  }, [load]);
  return { data, error, loading, reload: load, setData };
}

export const label = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
