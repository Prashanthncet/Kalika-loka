import { HttpError } from "../api";
import { ProviderError } from "../providers/http";

/**
 * The frontend reaches the backend through a Next.js rewrite whose proxy drops a connection that is silent for
 * 30 s. Retrieval + a busy local model can easily be quiet that long before the first token, so library streams
 * return their headers at once and send {"t":"ping"} every 8 s of silence (useStream ignores unknown events).
 * `make` does the slow work (retrieval, then an NDJSON Response from streamText/streamJson) and is piped through.
 */
export function withHeartbeat(make: () => Promise<Response>, everyMs = 8000) {
  const enc = new TextEncoder();
  const line = (o: unknown) => enc.encode(JSON.stringify(o) + "\n");
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let last = Date.now();
      let open = true;
      const send = (b: Uint8Array) => {
        if (!open) return;
        last = Date.now();
        controller.enqueue(b);
      };
      const timer = setInterval(() => {
        if (Date.now() - last >= everyMs - 50) send(line({ t: "ping" }));
      }, Math.max(1000, everyMs / 2));
      send(line({ t: "ping" }));
      try {
        const res = await make();
        if (!res.body) throw new Error("empty stream");
        const reader = res.body.getReader();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) send(value);
        }
      } catch (e) {
        send(line(errorEvent(e)));
      } finally {
        clearInterval(timer);
        open = false;
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

function errorEvent(e: unknown) {
  if (e instanceof HttpError) return { t: "error", code: e.code, message: e.message };
  if (e instanceof ProviderError) return { t: "error", code: "provider_unavailable", message: `${e.provider} is unavailable. ${e.hint}` };
  console.error("[library] stream failed", e instanceof Error ? e.message : "unknown");
  return { t: "error", code: "internal_error", message: "Something went wrong. Please try again." };
}
