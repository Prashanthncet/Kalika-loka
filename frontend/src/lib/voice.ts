"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api, ApiError } from "@/lib/client";

/**
 * Hands-free voice turns with automatic language detection (Kannada / Telugu / English).
 * The browser's SpeechRecognition cannot detect the language, so this hook records each utterance itself,
 * finds the end of speech with a simple energy VAD, encodes a 16 kHz mono WAV and sends it to
 * POST /api/v1/speech/understand, which returns the transcript and the detected language.
 *
 *   const v = useVoiceTurn({ onFinal: (text, { language }) => send(text), onIdle: () => setHandsFree(false) });
 *   await v.start();   // listen for ONE utterance; call again after the tutor has finished speaking
 */

export type VoiceLang = "en" | "kn" | "te" | "hi" | "other";
export type VoiceTurnOpts = {
  /** Called once per utterance with the transcript (never called with empty text). */
  onFinal: (text: string, info: { language: VoiceLang; durationMs: number }) => void;
  /** Called when nothing was said for `idleMs` while listening (the caller decides to stop hands-free mode). */
  onIdle?: () => void;
  idleMs?: number; // default 20000: no speech started since start() was called
  silenceMs?: number; // default 1400: end of utterance = this much silence after speech
  maxMs?: number; // default 60000 hard cap for one utterance
};

export const TARGET_RATE = 16000;

/** Average-downsample mono float samples (box filter, so it also low-passes). Returns the input if no change is needed. */
export function downsample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (toRate >= fromRate) return input;
  const ratio = fromRate / toRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / (end - start);
  }
  return out;
}

/** Wrap mono float samples (-1..1) into a 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

const MSG_BLOCKED = "Microphone access was blocked. Allow it in your browser settings, or type instead.";
const MSG_NO_MIC = "No microphone was found. You can type instead.";
const MSG_CONSENT = "Please allow microphone use first.";
const MSG_RETRY = "I could not understand that. Please say it again.";
const MSG_SILENT_MIC = "I can't hear your microphone. Check it isn't muted and the right microphone is chosen, then try again.";

const noop = () => () => {};
const canRecord = () => typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);

const PREROLL_MS = 400;
const CALIB_MS = 400;
const START_MS = 150;
const MIN_SPEECH_MS = 250;
const TAIL_MS = 300;
const MIC_KEEP_MS = 60_000;
// Speech cut-off = background noise x NOISE_MULT, kept inside [ABS_FLOOR, MAX_THRESHOLD].
// Laptop and phone mics often give quiet speech (RMS ~0.01-0.03), so the ceiling must stay low.
const ABS_FLOOR = 0.006;
const MAX_THRESHOLD = 0.03;
const NOISE_MULT = 2.5;
/** Below this peak for a whole listening session the mic is sending (almost) nothing: muted or the wrong device. */
const DEAD_MIC_PEAK = 0.002;
/** No audio frames at all this long after start(): the audio graph is stuck, rebuild it once. */
const NO_FRAMES_MS = 2500;
const cutoff = (noise: number) => Math.min(MAX_THRESHOLD, Math.max(ABS_FLOOR, noise * NOISE_MULT));

type Chunk = { data: Float32Array; ms: number };
type Session = {
  gen: number;
  elapsed: number; // ms of audio seen since start()
  calib: number[];
  noise: number;
  threshold: number;
  pre: Chunk[]; // rolling pre-roll
  preMs: number;
  speech: Chunk[] | null; // non-null once speech is confirmed
  above: number; // consecutive-ish ms above threshold (candidate)
  voiced: number; // total ms above threshold while speaking
  silence: number; // ms of silence since last voiced chunk
  speechStartAt: number;
  lastVoicedAt: number;
  peak: number; // loudest chunk seen, to tell a silent room from a dead mic
  frames: number;
  idleTimer: ReturnType<typeof setTimeout> | null;
  watchTimer: ReturnType<typeof setTimeout> | null;
  maxTimer: ReturnType<typeof setTimeout> | null;
};

type Graph = { stream: MediaStream; ctx: AudioContext; source: MediaStreamAudioSourceNode; proc: ScriptProcessorNode; mute: GainNode };

export function useVoiceTurn(opts: VoiceTurnOpts) {
  const idleMs = opts.idleMs ?? 20_000;
  const silenceMs = opts.silenceMs ?? 1400;
  const maxMs = opts.maxMs ?? 60_000;

  const supported = useSyncExternalStore(noop, canRecord, () => false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const level = useRef(0);

  const optsRef = useRef(opts);
  const cfg = useRef({ idleMs, silenceMs, maxMs });
  useEffect(() => {
    optsRef.current = opts;
    cfg.current = { idleMs, silenceMs, maxMs };
  });

  const graph = useRef<Graph | null>(null);
  const sess = useRef<Session | null>(null);
  const gen = useRef(0);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const noiseMemo = useRef<number | null>(null);

  const clearSessionTimers = (s: Session | null) => {
    if (s?.idleTimer) clearTimeout(s.idleTimer);
    if (s?.maxTimer) clearTimeout(s.maxTimer);
    if (s?.watchTimer) clearTimeout(s.watchTimer);
  };

  const closeMic = useCallback(() => {
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    releaseTimer.current = null;
    const g = graph.current;
    graph.current = null;
    if (!g) return;
    g.proc.onaudioprocess = null;
    try {
      g.source.disconnect();
      g.proc.disconnect();
      g.mute.disconnect();
    } catch {}
    g.stream.getTracks().forEach((t) => t.stop());
    void g.ctx.close().catch(() => {});
    level.current = 0;
  }, [level]);

  const scheduleRelease = useCallback(() => {
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    releaseTimer.current = setTimeout(() => {
      if (!sess.current) closeMic();
    }, MIC_KEEP_MS);
  }, [closeMic]);

  /** End the listening session (no upload). */
  const endSession = useCallback(() => {
    clearSessionTimers(sess.current);
    sess.current = null;
    if (alive.current) {
      setListening(false);
      setSpeaking(false);
    }
    scheduleRelease();
  }, [scheduleRelease]);

  const upload = useCallback(async (samples: Float32Array, rate: number, durationMs: number, myGen: number) => {
    setTranscribing(true);
    try {
      const wav = encodeWav(downsample(samples, rate, TARGET_RATE), Math.min(rate, TARGET_RATE));
      const form = new FormData();
      form.set("audio", wav, "speech.wav");
      const out = await api<{ text: string; language: VoiceLang }>("/speech/understand", { method: "POST", form });
      if (!alive.current || gen.current !== myGen) return;
      const text = (out.text ?? "").trim();
      if (text) optsRef.current.onFinal(text, { language: out.language ?? "other", durationMs });
      else setError("I could not hear anything. Please say it again.");
    } catch (e) {
      if (!alive.current || gen.current !== myGen) return;
      const err = e as ApiError;
      setError(err.status === 403 && err.code === "consent_required" ? MSG_CONSENT : MSG_RETRY);
    } finally {
      if (alive.current && gen.current === myGen) setTranscribing(false);
    }
  }, []);

  /** Stop listening and send what was captured (if confirmed speech). */
  const finish = useCallback(
    (s: Session) => {
      if (sess.current !== s) return;
      const g = graph.current;
      const chunks = s.speech;
      const rate = g?.ctx.sampleRate ?? 48000;
      const startAt = s.speechStartAt;
      const lastVoiced = s.lastVoicedAt;
      endSession();
      if (!chunks || !g) return;
      // Drop the long trailing silence, keep a short tail.
      let drop = 0;
      let keep = chunks.length;
      while (keep > 1 && drop + chunks[keep - 1].ms <= s.silence - TAIL_MS) {
        drop += chunks[keep - 1].ms;
        keep--;
      }
      const used = chunks.slice(0, keep);
      const total = used.reduce((n, c) => n + c.data.length, 0);
      const all = new Float32Array(total);
      let o = 0;
      for (const c of used) {
        all.set(c.data, o);
        o += c.data.length;
      }
      void upload(all, rate, Math.max(0, Math.round(lastVoiced - startAt)), s.gen);
    },
    [endSession, upload],
  );

  const onChunk = useCallback(
    (s: Session, data: Float32Array, rate: number) => {
      if (sess.current !== s) return;
      const ms = (data.length / rate) * 1000;
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);
      level.current = Math.min(1, rms * 6);
      s.frames++;
      if (rms > s.peak) s.peak = rms;
      const chunk: Chunk = { data: new Float32Array(data), ms };
      s.elapsed += ms;

      // Noise calibration: the quietest part (10th percentile) of the first ~400 ms, so speech that starts
      // right away is not mistaken for room noise.
      if (s.elapsed <= CALIB_MS + ms) {
        s.calib.push(rms);
        const sorted = [...s.calib].sort((a, b) => a - b);
        s.noise = sorted[Math.floor((sorted.length - 1) * 0.1)];
        if (noiseMemo.current !== null) s.noise = Math.min(s.noise, noiseMemo.current * 1.5);
        s.threshold = cutoff(s.noise);
      }
      const calibrating = s.elapsed <= CALIB_MS;
      const loud = rms > s.threshold;

      if (!s.speech) {
        s.pre.push(chunk);
        s.preMs += ms;
        while (s.preMs - s.pre[0].ms > PREROLL_MS + START_MS && s.pre.length > 1) s.preMs -= s.pre.shift()!.ms;
        if (calibrating) return;
        if (loud) s.above += ms;
        else {
          s.above = Math.max(0, s.above - ms * 2);
          // Follow the room noise while waiting: quickly down, slowly up, and only from clearly quiet chunks,
          // so soft speech just under the cut-off can never push the cut-off up out of reach.
          if (rms < s.noise) s.noise = s.noise * 0.8 + rms * 0.2;
          else if (rms < s.threshold * 0.7) s.noise = s.noise * 0.98 + rms * 0.02;
          s.threshold = cutoff(s.noise);
          noiseMemo.current = s.noise;
        }
        if (s.above >= START_MS) {
          s.speech = [...s.pre];
          s.pre = [];
          s.voiced = s.above;
          s.silence = 0;
          s.speechStartAt = s.elapsed - s.above;
          s.lastVoicedAt = s.elapsed;
          if (s.idleTimer) clearTimeout(s.idleTimer);
          s.idleTimer = null;
          s.maxTimer = setTimeout(() => finish(s), cfg.current.maxMs);
          setSpeaking(true);
        }
        return;
      }

      s.speech.push(chunk);
      if (loud) {
        s.voiced += ms;
        s.silence = 0;
        s.lastVoicedAt = s.elapsed;
      } else {
        s.silence += ms;
        if (s.silence >= cfg.current.silenceMs) {
          if (s.voiced < MIN_SPEECH_MS) {
            // A blip, not speech: forget it and keep listening.
            if (s.maxTimer) clearTimeout(s.maxTimer);
            s.maxTimer = null;
            s.speech = null;
            s.above = 0;
            s.pre = [];
            s.preMs = 0;
            setSpeaking(false);
          } else finish(s);
        }
      }
    },
    [finish, level],
  );

  const acquire = useCallback(async (): Promise<Graph | null> => {
    if (graph.current && graph.current.stream.getTracks().some((t) => t.readyState === "live")) return graph.current;
    closeMic();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
    } catch (e) {
      const name = (e as DOMException)?.name;
      setError(name === "NotAllowedError" || name === "SecurityError" ? MSG_BLOCKED : name === "NotFoundError" || name === "OverconstrainedError" ? MSG_NO_MIC : MSG_RETRY);
      return null;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const source = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(2048, 1, 1);
    const mute = ctx.createGain();
    mute.gain.value = 0;
    source.connect(proc);
    proc.connect(mute);
    mute.connect(ctx.destination);
    const g: Graph = { stream, ctx, source, proc, mute };
    proc.onaudioprocess = (ev) => {
      const s = sess.current;
      if (s) onChunk(s, ev.inputBuffer.getChannelData(0), ctx.sampleRate);
    };
    stream.getAudioTracks().forEach((t) =>
      t.addEventListener("ended", () => {
        if (graph.current === g) {
          closeMic();
          if (sess.current) {
            clearSessionTimers(sess.current);
            sess.current = null;
            setListening(false);
            setSpeaking(false);
            setError(MSG_NO_MIC);
          }
        }
      }),
    );
    graph.current = g;
    return g;
  }, [closeMic, onChunk]);

  const start = useCallback(async (): Promise<boolean> => {
    if (!supported) {
      setError(MSG_NO_MIC);
      return false;
    }
    setError(null);
    clearSessionTimers(sess.current);
    sess.current = null;
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    const myGen = ++gen.current;
    setTranscribing(false);
    const g = await acquire();
    if (!g) return false;
    if (!alive.current || gen.current !== myGen) {
      // abort()/another start() ran while the mic prompt was open
      return false;
    }
    if (g.ctx.state === "suspended") await g.ctx.resume().catch(() => {});
    const s: Session = {
      gen: myGen,
      elapsed: 0,
      calib: [],
      noise: 0,
      threshold: ABS_FLOOR,
      pre: [],
      preMs: 0,
      speech: null,
      above: 0,
      voiced: 0,
      silence: 0,
      speechStartAt: 0,
      lastVoicedAt: 0,
      peak: 0,
      frames: 0,
      idleTimer: null,
      watchTimer: null,
      maxTimer: null,
    };
    s.idleTimer = setTimeout(() => {
      if (sess.current !== s || s.speech) return;
      endSession();
      // Not a quiet room but a microphone that sends nothing: say so instead of "it was quiet".
      if (s.peak < DEAD_MIC_PEAK) setError(MSG_SILENT_MIC);
      else optsRef.current.onIdle?.();
    }, cfg.current.idleMs);
    // A suspended or stuck audio graph delivers no frames at all: resume it, then rebuild the mic once.
    let rebuilt = false;
    const watch = () => {
      if (sess.current !== s) return;
      if (s.frames > 0) return;
      const cur = graph.current;
      if (cur && cur.ctx.state === "suspended") void cur.ctx.resume().catch(() => {});
      if (!rebuilt) {
        rebuilt = true;
        closeMic();
        void acquire().then((ng) => {
          if (ng && ng.ctx.state === "suspended") void ng.ctx.resume().catch(() => {});
        });
        s.watchTimer = setTimeout(watch, NO_FRAMES_MS);
      } else {
        endSession();
        setError(MSG_SILENT_MIC);
      }
    };
    s.watchTimer = setTimeout(watch, NO_FRAMES_MS);
    sess.current = s;
    setListening(true);
    setSpeaking(false);
    return true;
  }, [supported, acquire, endSession, closeMic]);

  const stop = useCallback(() => {
    const s = sess.current;
    if (!s) return;
    if (s.speech && s.voiced >= START_MS) finish(s);
    else endSession();
  }, [finish, endSession]);

  const abort = useCallback(() => {
    gen.current++;
    endSession();
    setTranscribing(false);
  }, [endSession]);

  const release = useCallback(() => {
    abort();
    closeMic();
  }, [abort, closeMic]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // eslint-disable-next-line react-hooks/exhaustive-deps
      gen.current++;
      clearSessionTimers(sess.current);
      sess.current = null;
      closeMic();
    };
  }, [closeMic]);

  return { supported, listening, speaking, transcribing, level, interim: "", error, setError, start, stop, abort, release };
}
