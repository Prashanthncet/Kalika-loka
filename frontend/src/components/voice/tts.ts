"use client";
import { getVoiceId, pickBrowserVoice, presetById } from "@/lib/voices";

let serverTtsDownUntil = 0; // after a failure, go straight to the browser voice for a while

export type Speech = { done: Promise<void>; stop: () => void };

const rmsOf = (buf: Float32Array) => {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
};

/**
 * Speak `text` in the learner's chosen voice and report when it has finished (or was stopped).
 * Same engines as ListenButton's speak(): Kokoro/Piper on this computer first, then the browser's voices.
 * `level` gets a live 0-1 loudness for the voice orb: measured from the audio when it plays through `ctx`,
 * otherwise a pulse on every spoken word.
 */
export function speakUntilDone(text: string, { lang = "en", ctx, level }: { lang?: "en" | "kn"; ctx?: AudioContext | null; level?: { current: number } } = {}): Speech {
  let stopped = false;
  let cleanup = () => {};
  let resolve!: () => void;
  const done = new Promise<void>((r) => (resolve = r));
  const finish = () => {
    cleanup();
    cleanup = () => {};
    if (level) level.current = 0;
    resolve();
  };
  const ac = new AbortController();
  const preset = presetById(getVoiceId());

  async function viaServer(): Promise<boolean> {
    if (lang !== "en" || !preset.kokoro || Date.now() < serverTtsDownUntil) return false;
    let res: Response;
    try {
      res = await fetch("/api/v1/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang, voice: preset.kokoro }), signal: ac.signal });
      if (!res.ok) throw new Error("tts unavailable");
    } catch (e) {
      if (stopped || (e as Error).name === "AbortError") return true;
      serverTtsDownUntil = Date.now() + 2 * 60_000;
      return false;
    }
    const url = URL.createObjectURL(await res.blob());
    if (stopped) {
      URL.revokeObjectURL(url);
      return true;
    }
    const a = new Audio(url);
    let iv: ReturnType<typeof setInterval> | undefined;
    let nodes: AudioNode[] = [];
    if (ctx && ctx.state === "running" && level) {
      // route through the shared context so the orb can follow the real voice
      const src = ctx.createMediaElementSource(a);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      an.connect(ctx.destination);
      nodes = [src, an];
      const buf = new Float32Array(an.fftSize);
      iv = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        level.current = level.current * 0.5 + Math.min(1, rmsOf(buf) * 5) * 0.5;
      }, 40);
    } else if (level) {
      // no audio graph to measure (e.g. before the first tap): a gentle talking rhythm instead
      const t0 = performance.now();
      iv = setInterval(() => {
        const t = (performance.now() - t0) / 1000;
        level.current = 0.3 + 0.2 * Math.abs(Math.sin(t * 5.3)) * (0.6 + 0.4 * Math.sin(t * 1.7));
      }, 40);
    }
    cleanup = () => {
      clearInterval(iv);
      a.onended = a.onerror = null;
      a.pause();
      nodes.forEach((n) => n.disconnect());
      URL.revokeObjectURL(url);
    };
    a.onended = finish;
    a.onerror = finish;
    try {
      await a.play();
      return true;
    } catch {
      cleanup();
      cleanup = () => {};
      return stopped; // autoplay refused: let the browser voice try
    }
  }

  function viaBrowser() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return finish();
    const ss = window.speechSynthesis;
    ss.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickBrowserVoice(preset, lang);
    if (v) u.voice = v;
    u.lang = v?.lang ?? (lang === "kn" ? "kn-IN" : "en-IN");
    u.rate = lang === "kn" ? 0.9 : preset.rate;
    u.pitch = lang === "kn" ? 1 : preset.pitch;
    let pulse = 0.6;
    const t0 = performance.now();
    const iv = setInterval(() => {
      pulse *= 0.86;
      if (level) level.current = Math.min(1, 0.22 + pulse + 0.08 * Math.sin((performance.now() - t0) / 90));
    }, 40);
    u.onboundary = () => (pulse = 0.75);
    // Some browsers never fire `end` (no voices installed, long text): don't hang the conversation.
    const words = text.split(/\s+/).length;
    const safety = setTimeout(finish, Math.max(5000, (words * 600) / u.rate + 4000));
    cleanup = () => {
      clearInterval(iv);
      clearTimeout(safety);
      u.onend = u.onerror = u.onboundary = null;
      ss.cancel();
    };
    u.onend = finish;
    u.onerror = finish;
    ss.speak(u);
  }

  void (async () => {
    if (!(await viaServer()) && !stopped) viaBrowser();
  })();

  return {
    done,
    stop: () => {
      if (stopped) return;
      stopped = true;
      ac.abort();
      finish();
    },
  };
}
