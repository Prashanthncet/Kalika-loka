"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Browser speech recognition (Web Speech API) for voice-first screens.
 *   const sr = useSpeechRecognition({ lang: "en-IN", onFinal: (text, durationMs) => send(text) });
 *   sr.start() / sr.stop() (finish now) / sr.abort() (discard)
 *   sr.interim   live transcript while listening
 * Stops by itself after `silenceMs` of quiet once something was heard (or `noSpeechMs` if nothing was).
 * `supported` is false in Firefox and some mobile browsers: show a text box instead.
 * Note: Chrome and Edge send the audio to their own online speech service.
 */

type Alt = { transcript: string };
type Result = ArrayLike<Alt> & { isFinal: boolean };
type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function ctor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};
/** True when the browser can recognise speech (false on the server and in Firefox). */
export function useSpeechSupported() {
  return useSyncExternalStore(noop, () => !!ctor(), () => false);
}

export const SPEECH_ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow it in your browser settings, or type instead.",
  "service-not-allowed": "Speech recognition is blocked in this browser. Please type instead.",
  "no-speech": "I could not hear anything. Tap the mic and try again.",
  network: "Your browser's speech recognition needs an internet connection. You can type instead.",
  "audio-capture": "No microphone was found. You can type instead.",
};

export type SpeechOpts = {
  lang?: string;
  silenceMs?: number;
  noSpeechMs?: number;
  maxMs?: number;
  onFinal: (text: string, durationMs: number | null) => void;
};

export function useSpeechRecognition({ lang = "en-IN", silenceMs = 1800, noSpeechMs = 9000, maxMs = 90_000, onFinal }: SpeechOpts) {
  const supported = useSpeechSupported();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Rec | null>(null);
  const text = useRef("");
  const cancelled = useRef(false);
  const speechStart = useRef<number | null>(null);
  const lastResult = useRef<number | null>(null);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinalRef = useRef(onFinal);
  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const clearTimers = () => {
    if (silence.current) clearTimeout(silence.current);
    if (cap.current) clearTimeout(cap.current);
  };
  const armSilence = (ms: number) => {
    if (silence.current) clearTimeout(silence.current);
    silence.current = setTimeout(() => rec.current?.stop(), ms);
  };

  const start = useCallback(() => {
    const C = ctor();
    if (!C) {
      setError("Speech recognition is not available in this browser. Please type instead.");
      return false;
    }
    rec.current?.abort();
    const r = new C();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    text.current = "";
    cancelled.current = false;
    speechStart.current = null;
    lastResult.current = null;
    const startedAt = Date.now();
    r.onspeechstart = () => {
      speechStart.current ??= Date.now();
    };
    r.onresult = (e) => {
      let fin = "";
      let mid = "";
      for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript + " ") : (mid += e.results[i][0].transcript + " "));
      const all = (fin + mid).replace(/\s+/g, " ").trim();
      text.current = all; // interim words count too, so stopping early loses nothing
      setInterim(all);
      const now = Date.now();
      speechStart.current ??= Math.max(startedAt, now - 1200);
      lastResult.current = now;
      armSilence(silenceMs);
    };
    r.onerror = (e) => {
      if (e.error === "aborted") return;
      if (e.error === "no-speech" && text.current) return;
      setError(SPEECH_ERRORS[e.error] ?? "Speech recognition stopped unexpectedly. Try again or type instead.");
    };
    r.onend = () => {
      clearTimers();
      setListening(false);
      setInterim("");
      rec.current = null;
      const t = text.current.trim();
      if (cancelled.current || !t) return;
      const dur = speechStart.current && lastResult.current ? lastResult.current - speechStart.current : null;
      onFinalRef.current(t, dur && dur > 0 ? dur : null);
    };
    try {
      r.start();
    } catch {
      setError("Could not start speech recognition. Please try again.");
      return false;
    }
    rec.current = r;
    setError(null);
    setInterim("");
    setListening(true);
    armSilence(noSpeechMs);
    cap.current = setTimeout(() => r.stop(), maxMs);
    return true;
  }, [lang, silenceMs, noSpeechMs, maxMs]);

  const stop = useCallback(() => rec.current?.stop(), []);
  const abort = useCallback(() => {
    cancelled.current = true;
    rec.current?.abort();
  }, []);

  useEffect(
    () => () => {
      cancelled.current = true;
      rec.current?.abort();
      clearTimers();
    },
    [],
  );

  return { supported, listening, interim, error, setError, start, stop, abort };
}

/**
 * Live microphone level (0-1) for a meter, read from a ref so the meter can animate without re-rendering.
 * `available` is false when the browser gives no stream (then show a gentle animation instead).
 */
export function useMicLevel(active: boolean) {
  const level = useRef(0);
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let raf = 0;
    let stopped = false;
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctx = new AC();
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.fftSize);
        setAvailable(true);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          const rms = Math.sqrt(sum / buf.length);
          level.current = level.current * 0.6 + Math.min(1, rms * 4) * 0.4;
          raf = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch(() => setAvailable(false));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      level.current = 0;
      setAvailable(false);
    };
  }, [active]);
  return { level, available };
}
