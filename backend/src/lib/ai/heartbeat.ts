/**
 * Keeps an NDJSON stream alive while the model is silent (queued behind another request, or a
 * non-streamed repair call). The frontend reaches the API through a Next rewrite whose proxy drops a
 * connection after 30 s without bytes, so we send `{"t":"ping"}` at once and then every `everyMs`
 * of silence. `useStream` ignores event types it does not know.
 */
export function withHeartbeat(res: Response, everyMs = 10_000): Response {
  if (!res.body) return res;
  const ping = new TextEncoder().encode(JSON.stringify({ t: "ping" }) + "\n");
  const reader = res.body.getReader();
  let timer: ReturnType<typeof setInterval> | undefined;
  let last = Date.now();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(ping);
      timer = setInterval(() => {
        if (Date.now() - last >= everyMs) {
          last = Date.now();
          try {
            c.enqueue(ping);
          } catch {
            clearInterval(timer);
          }
        }
      }, 1000);
    },
    async pull(c) {
      const { value, done } = await reader.read();
      if (done) {
        clearInterval(timer);
        c.close();
        return;
      }
      last = Date.now();
      c.enqueue(value);
    },
    cancel(reason) {
      clearInterval(timer);
      return reader.cancel(reason);
    },
  });
  return new Response(body, { status: res.status, headers: res.headers });
}
