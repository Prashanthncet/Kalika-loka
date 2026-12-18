"use client";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/client";
import { SPEECH_ERRORS } from "@/lib/speech";
import { speakUntilDone, type Speech } from "./tts";

/**
 * Hands-free voice conversation (Gemini Live style):
 *   tap -> listening -> (you pause) -> transcribing -> thinking -> speaking -> listening -> ... until stopped.
 *
 * End of speech is detected on the device with a Web Audio analyser: a short calibration of the room's
 * background noise, then RMS voice-activity detection. Once speech was heard, ~1.3 s of quiet sends it.
 * Nothing is sent when nothing was said; one answer is capped at 45 s.
 *
 * Transcription reuses the app's offline-first path: the recording goes to POST /speech/transcribe
 * (the speech service on this computer). When that service is not running we switch to the browser's
 * own recogniser (Chrome/Edge), whose results also feed the silence detector.
 *
 * The mic is muted while the tutor speaks so it never hears itself; tapping then interrupts and listens.
 */

export type VoicePhase = "idle" | "starting" | "listening" | "transcribing" | "thinking" | "speaking";
export type VoiceError = { message: string; retry?: () => void; typeInstead?: boolean };

export type HandsFreeOpts = {
  /** Send the learner's words; resolve with the reply to speak ("" to speak nothing), or null on failure (the loop stops). */
  respond: (text: string, durationMs: number | null) => Promise<string | null>;
  speakReplies?: boolean;
  lang?: "en" | "kn";
  silenceMs?: number;
  maxMs?: number;
  noSpeechMs?: number;
};

type Ui = {
  setPhase: (p: VoicePhase) => void;
  setOn: (v: boolean) => void;
  setHeard: (v: boolean) => void;
  setInterim: (v: string) => void;
  setError: (e: VoiceError | null) => void;
  setNotice: (n: string | null) => void;
  setNeedsConsent: (v: boolean) => void;
};

type SrResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<SrResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
function srCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const pickMime = () =>
  typeof MediaRecorder === "undefined" ? undefined : ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));

/** Whether this browser can do voice at all (mic + a way to turn it into text). */
export function voiceCapable() {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return false;
  return !!pickMime() || !!srCtor();
}

let serverSttDown = false; // remembered for this page session once the speech service proved unreachable

const CALIBRATE_MS = 350;
const MIN_SPEECH_MS = 180;
const TICK_MS = 40;
// Whisper's usual output for a silent or noise-only clip.
const NOISE_ONLY = /^[\s.,!?…-]*$|^\[?(blank_audio|silence|music|noise|inaudible)\]?$|^\(.*\)$/i;

class VoiceLoop {
  readonly level = { current: 0 };
  private phase: VoicePhase = "idle";
  private on = false;
  private gen = 0;
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private an: AnalyserNode | null = null;
  private buf: Float32Array<ArrayBuffer> | null = null;
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private sr: Recognition | null = null;
  private srText = "";
  private srError: string | null = null;
  private srStarts: number[] = [];
  private vad: ReturnType<typeof setInterval> | null = null;
  private tts: Speech | null = null;
  private empties = 0;
  // per utterance
  private t0 = 0;
  private lastTick = 0;
  private calib: number[] = [];
  private noise = 0;
  private voiced = 0;
  private heard = false;
  private heardAt = 0;
  private lastVoice = 0;

  private current: HandsFreeOpts;
  constructor(
    private ui: Ui,
    opts: HandsFreeOpts,
  ) {
    this.current = opts;
  }

  /** Latest options from the component (the page's callbacks change every render). */
  setOptions(o: HandsFreeOpts) {
    this.current = o;
  }
  private opts() {
    return this.current;
  }

  get isOn() {
    return this.on;
  }

  private setPhase(p: VoicePhase) {
    this.phase = p;
    this.ui.setPhase(p);
  }

  /** Main button. */
  tap = () => {
    switch (this.phase) {
      case "idle":
        return void this.start();
      case "listening":
        return this.heard ? this.finish(this.gen) : this.stop();
      case "speaking":
        if (this.on) return this.tts?.stop(); // interrupt: the loop goes straight back to listening
        this.tts?.stop();
        return void this.start();
      default:
        return this.stop();
    }
  };

  start = async () => {
    if (this.on) return;
    this.tts?.stop();
    const g = ++this.gen;
    this.on = true;
    this.empties = 0;
    this.ui.setOn(true);
    this.ui.setError(null);
    this.ui.setNotice(null);
    this.makeContext(); // inside the tap, so the browser lets it run
    await this.listen(g);
  };

  /** Speak a line while the loop is off (e.g. the tutor's opening). Tapping interrupts and starts listening. */
  say = (text: string) => {
    if (this.on || !text) return;
    this.tts?.stop();
    const g = ++this.gen;
    this.setPhase("speaking");
    const s = speakUntilDone(text, { lang: this.opts().lang, ctx: this.ctx, level: this.level });
    this.tts = s;
    void s.done.then(() => {
      if (this.tts === s) this.tts = null;
      if (g === this.gen && !this.on) this.setPhase("idle");
    });
  };

  /** Send text through the loop (used by Retry after a failed reply); listening resumes afterwards. */
  submit = async (text: string, durationMs: number | null = null) => {
    this.tts?.stop();
    const g = ++this.gen;
    this.on = true;
    this.ui.setOn(true);
    this.ui.setError(null);
    this.ui.setNotice(null);
    this.makeContext();
    await this.handle(g, text, durationMs);
  };

  /** Stop everything and release the microphone. */
  stop = () => {
    this.gen++;
    this.on = false;
    this.clearVad();
    if (this.rec) {
      const r = this.rec;
      this.rec = null;
      r.ondataavailable = null;
      r.onstop = null;
      if (r.state !== "inactive") r.stop();
    }
    if (this.sr) {
      const r = this.sr;
      this.sr = null;
      r.onend = r.onresult = r.onerror = null;
      r.abort();
    }
    this.tts?.stop();
    this.tts = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.an = null;
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.level.current = 0;
    this.ui.setOn(false);
    this.ui.setHeard(false);
    this.ui.setInterim("");
    this.setPhase("idle");
  };

  clearError = () => this.ui.setError(null);

  private fail(e: VoiceError) {
    this.stop();
    this.ui.setError(e);
  }

  private makeContext() {
    if (this.ctx || typeof window === "undefined") return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    void this.ctx.resume().catch(() => {});
  }

  private async openMic(g: number): Promise<boolean> {
    if (this.stream?.active && this.an) {
      this.stream.getAudioTracks().forEach((t) => (t.enabled = true));
      return true;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.fail({ message: "This page cannot use the microphone (browsers only allow it on https or localhost). Please type instead.", typeInstead: true });
      return false;
    }
    this.setPhase("starting");
    let s: MediaStream;
    try {
      s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      if (g !== this.gen) return false;
      const name = (e as DOMException).name;
      this.fail(
        name === "NotFoundError" || name === "OverconstrainedError"
          ? { message: SPEECH_ERRORS["audio-capture"], typeInstead: true }
          : name === "NotReadableError"
            ? { message: "Another app is using the microphone. Close it and try again, or type instead.", retry: () => void this.start(), typeInstead: true }
            : { message: "Microphone access was blocked. Allow it from the lock icon in the address bar, or type instead.", retry: () => void this.start(), typeInstead: true },
      );
      return false;
    }
    if (g !== this.gen) {
      s.getTracks().forEach((t) => t.stop());
      return false;
    }
    this.stream = s;
    this.makeContext();
    if (this.ctx) {
      const an = this.ctx.createAnalyser();
      an.fftSize = 1024;
      this.ctx.createMediaStreamSource(s).connect(an);
      this.an = an;
      this.buf = new Float32Array(an.fftSize);
      void this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private engine(): "server" | "browser" | null {
    if (!serverSttDown && pickMime()) return "server";
    return srCtor() ? "browser" : null;
  }

  private async listen(g: number) {
    if (!this.on || g !== this.gen) return;
    if (!(await this.openMic(g)) || g !== this.gen) return;
    const eng = this.engine();
    if (!eng) return this.fail({ message: "Voice input is not available in this browser. Please type instead.", typeInstead: true });
    this.t0 = this.lastTick = performance.now();
    this.calib = [];
    this.noise = 0;
    this.voiced = 0;
    this.heard = false;
    this.heardAt = this.lastVoice = 0;
    this.ui.setHeard(false);
    this.ui.setInterim("");
    this.setPhase("listening");
    if (eng === "server") this.startRecorder();
    else this.startRecognition(g);
    this.clearVad();
    this.vad = setInterval(() => this.tick(g), TICK_MS);
  }

  private startRecorder() {
    const mime = pickMime()!;
    const r = new MediaRecorder(this.stream!, { mimeType: mime });
    this.chunks = [];
    r.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    r.start();
    this.rec = r;
  }

  private startRecognition(g: number) {
    const C = srCtor()!;
    const r = new C();
    r.lang = this.opts().lang === "kn" ? "kn-IN" : "en-IN";
    r.continuous = true;
    r.interimResults = true;
    this.srText = "";
    this.srError = null;
    r.onresult = (e) => {
      let all = "";
      for (let i = 0; i < e.results.length; i++) all += e.results[i][0].transcript + " ";
      this.srText = all.replace(/\s+/g, " ").trim();
      this.ui.setInterim(this.srText);
      if (g !== this.gen || this.phase !== "listening" || !this.srText) return;
      const now = performance.now();
      if (!this.heard) this.markHeard(now - 800);
      this.lastVoice = now;
    };
    r.onerror = (e) => {
      if (e.error !== "aborted" && e.error !== "no-speech") this.srError = e.error;
    };
    r.onend = () => {
      if (this.sr !== r) return;
      this.sr = null;
      if (g !== this.gen) return;
      const text = this.srText.trim();
      const err = this.srError;
      if (text) {
        this.clearVad();
        const dur = this.heard ? Math.max(0, this.lastVoice - this.heardAt) : null;
        this.empties = 0;
        void this.handle(g, text, dur || null);
      } else if (err) {
        this.fail({ message: SPEECH_ERRORS[err] ?? "Speech recognition stopped unexpectedly. Try again or type instead.", retry: () => void this.start(), typeInstead: true });
      } else if (this.phase === "listening") {
        // the recogniser gave up on its own (it does after a quiet spell): keep listening
        const now = performance.now();
        this.srStarts = [...this.srStarts.filter((t) => now - t < 4000), now];
        if (this.srStarts.length > 3) return this.fail({ message: "Speech recognition keeps stopping. Try again or type instead.", retry: () => void this.start(), typeInstead: true });
        this.startRecognition(g);
      } else this.empty(g);
    };
    try {
      r.start();
    } catch {
      return this.fail({ message: "Could not start speech recognition. Please try again.", retry: () => void this.start(), typeInstead: true });
    }
    this.sr = r;
  }

  private markHeard(at: number) {
    this.heard = true;
    this.heardAt = at;
    this.lastVoice = performance.now();
    this.ui.setHeard(true);
    this.ui.setNotice(null);
  }

  private clearVad() {
    if (this.vad) clearInterval(this.vad);
    this.vad = null;
  }

  /** Voice-activity detection, every 40 ms while listening. */
  private tick(g: number) {
    if (g !== this.gen || this.phase !== "listening") return this.clearVad();
    const now = performance.now();
    const dt = Math.min(250, now - this.lastTick);
    this.lastTick = now;
    let rms = 0;
    if (this.an && this.buf) {
      this.an.getFloatTimeDomainData(this.buf);
      let s = 0;
      for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i];
      rms = Math.sqrt(s / this.buf.length);
    }
    this.level.current = this.level.current * 0.55 + Math.min(1, rms * 7) * 0.45;
    const o = this.opts();
    const since = now - this.t0;
    if (since < CALIBRATE_MS) {
      this.calib.push(rms);
      return;
    }
    if (!this.noise) {
      const sorted = [...this.calib].sort((a, b) => a - b);
      this.noise = Math.max(0.002, sorted[Math.floor(sorted.length * 0.3)] ?? 0.004); // low percentile: robust if they start talking at once
    }
    const threshold = Math.min(0.1, Math.max(0.014, this.noise * 3 + 0.006));
    if (!this.heard) {
      if (rms > threshold) this.voiced += dt;
      else {
        this.voiced = Math.max(0, this.voiced - dt / 2);
        this.noise = this.noise * 0.97 + rms * 0.03; // follow a slowly changing room
      }
      if (this.voiced >= MIN_SPEECH_MS) this.markHeard(now - this.voiced);
      else if (since > (o.noSpeechMs ?? 20_000)) {
        this.stop();
        this.ui.setNotice("I did not hear anything, so I paused. Tap the mic when you are ready.");
      }
      return;
    }
    if (rms > threshold * 0.7) this.lastVoice = now;
    if (now - this.lastVoice > (o.silenceMs ?? 1300) || now - this.heardAt > (o.maxMs ?? 45_000)) this.finish(g);
  }

  /** End of the learner's turn: transcribe what was said. */
  private finish(g: number) {
    if (g !== this.gen || this.phase !== "listening") return;
    this.clearVad();
    const dur = this.heard ? Math.max(0, this.lastVoice - this.heardAt) : null;
    this.setPhase("transcribing");
    this.level.current = 0;
    this.stream?.getAudioTracks().forEach((t) => (t.enabled = false));
    if (this.rec) {
      const r = this.rec;
      this.rec = null;
      r.onstop = () => {
        const blob = new Blob(this.chunks, { type: r.mimeType.split(";")[0] || "audio/webm" });
        this.chunks = [];
        void this.transcribe(g, blob, dur);
      };
      r.stop();
    } else if (this.sr) this.sr.stop(); // its onend hands over the text
    else this.empty(g);
  }

  private async transcribe(g: number, blob: Blob, dur: number | null) {
    if (g !== this.gen) return;
    if (blob.size < 800) return this.empty(g);
    try {
      const form = new FormData();
      form.set("audio", blob, "rec");
      form.set("language", this.opts().lang ?? "en");
      const out = await api<{ transcript: string }>("/speech/transcribe", { method: "POST", form });
      if (g !== this.gen) return;
      const text = (out.transcript ?? "").trim();
      if (!text || NOISE_ONLY.test(text)) return this.empty(g);
      this.empties = 0;
      await this.handle(g, text, dur);
    } catch (e) {
      if (g !== this.gen) return;
      const err = e as ApiError;
      if ((err.code === "provider_unavailable" || err.code === "feature_disabled") && srCtor()) {
        serverSttDown = true;
        this.ui.setNotice("The speech service on this computer is not running, so I switched to your browser's speech recognition. Please say that again.");
        return void this.listen(g);
      }
      if (err.code === "consent_required") {
        this.stop();
        return this.ui.setNeedsConsent(true); // consent was withdrawn elsewhere: ask again
      }
      if (err.code === "provider_unavailable" || err.code === "feature_disabled")
        return this.fail({ message: "Speech recognition is not running right now. You can type your answer instead.", typeInstead: true });
      this.fail({ message: err.message || "Could not turn your speech into text.", retry: () => void this.retryTranscribe(blob, dur) });
    }
  }

  private async retryTranscribe(blob: Blob, dur: number | null) {
    const g = ++this.gen;
    this.on = true;
    this.ui.setOn(true);
    this.ui.setError(null);
    this.makeContext();
    this.setPhase("transcribing");
    await this.transcribe(g, blob, dur);
  }

  private empty(g: number) {
    if (g !== this.gen) return;
    this.empties++;
    if (this.empties >= 3) {
      this.stop();
      this.ui.setNotice("I could not make out any words, so I paused. Tap the mic to try again, or type instead.");
      return;
    }
    this.ui.setNotice("I did not catch that. Please say it again.");
    void this.listen(g);
  }

  /** Thinking -> speaking -> listening again. */
  private async handle(g: number, text: string, dur: number | null) {
    this.setPhase("thinking");
    this.ui.setInterim("");
    this.ui.setHeard(false);
    let reply: string | null;
    try {
      reply = await this.opts().respond(text, dur);
    } catch {
      reply = null;
    }
    if (g !== this.gen) return;
    if (reply === null) return this.stop(); // the page shows the error with its own Retry
    const o = this.opts();
    if (reply && o.speakReplies !== false) {
      this.setPhase("speaking");
      this.stream?.getAudioTracks().forEach((t) => (t.enabled = false)); // the tutor must not hear itself
      const s = speakUntilDone(reply, { lang: o.lang, ctx: this.ctx, level: this.level });
      this.tts = s;
      await s.done;
      if (this.tts === s) this.tts = null;
      if (g !== this.gen) return;
    }
    await this.listen(g);
  }
}

/** React wrapper: state for rendering, stable actions, and cleanup when the page goes away. */
export function useHandsFree(opts: HandsFreeOpts) {
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [on, setOn] = useState(false);
  const [heard, setHeard] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<VoiceError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsConsent, setNeedsConsent] = useState(false);
  const [loop] = useState(() => new VoiceLoop({ setPhase, setOn, setHeard, setInterim, setError, setNotice, setNeedsConsent }, opts));
  useEffect(() => {
    loop.setOptions(opts);
  });

  useEffect(() => {
    const away = () => loop.stop();
    window.addEventListener("pagehide", away);
    return () => {
      window.removeEventListener("pagehide", away);
      loop.stop(); // leaving the page: stop speaking and release the microphone
    };
  }, [loop]);

  return { phase, on, heard, interim, error, notice, needsConsent, clearNeedsConsent: () => setNeedsConsent(false), level: loop.level, tap: loop.tap, start: loop.start, stop: loop.stop, say: loop.say, submit: loop.submit, clearError: loop.clearError };
}

export type HandsFree = ReturnType<typeof useHandsFree>;
