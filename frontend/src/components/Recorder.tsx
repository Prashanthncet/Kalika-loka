"use client";
import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MicOutlined from "@mui/icons-material/MicOutlined";
import StopCircleOutlined from "@mui/icons-material/StopCircleOutlined";
import { api, ApiError } from "@/lib/client";
import { Spinner } from "./ui";

const MAX_SECONDS = 60;
let browserSttPreferred = false; // remembered for this page session once the speech service proved unreachable

type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
function recognitionCtor(): (new () => BrowserRecognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => BrowserRecognition; webkitSpeechRecognition?: new () => BrowserRecognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
type Phase = "idle" | "recording" | "uploading";

const pickMime = () => ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));

/**
 * Record -> consent-gated upload -> editable transcript callback.
 * Shows recording state, elapsed time, permission explanation, cancel and retry.
 */
export default function Recorder({
  onTranscript,
  language = "en",
  audioConsent,
  onConsent,
}: {
  onTranscript: (text: string) => void;
  language?: "en" | "kn";
  audioConsent: boolean;
  onConsent?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [secs, setSecs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [askConsent, setAskConsent] = useState(false);
  const [consented, setConsented] = useState(audioConsent);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const cancelled = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const last = useRef<Blob | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [mode, setMode] = useState<"server" | "browser">(browserSttPreferred ? "browser" : "server");
  const [live, setLive] = useState("");
  const sr = useRef<BrowserRecognition | null>(null);
  const srText = useRef("");

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
      sr.current?.abort();
    },
    [],
  );

  /** Fallback when the speech service is down: the browser's own recogniser (Chrome/Edge). */
  function startBrowser() {
    const Ctor = recognitionCtor();
    if (!Ctor) return setError("Speech recognition is not available in this browser. Please type your answer instead.");
    const r = new Ctor();
    r.lang = language === "kn" ? "kn-IN" : "en-IN";
    r.continuous = true;
    r.interimResults = true;
    srText.current = "";
    cancelled.current = false;
    setLive("");
    r.onresult = (e) => {
      let finalText = "";
      let interim = "";
      for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? (finalText += e.results[i][0].transcript + " ") : (interim += e.results[i][0].transcript));
      srText.current = (finalText + interim).trim(); // keep interim words too, so stopping early loses nothing
      setLive((finalText + interim).trim());
    };
    r.onerror = (e) => {
      const msg: Record<string, string> = {
        "not-allowed": "Microphone access was blocked. Allow it in your browser settings, or type your answer instead.",
        "no-speech": "We could not hear any speech. Please try again.",
        network: "The browser's speech recognition needs an internet connection. Please type your answer instead.",
        "audio-capture": "No microphone was found.",
      };
      setError(msg[e.error] ?? "Speech recognition stopped unexpectedly. Please try again or type your answer.");
    };
    r.onend = () => {
      if (timer.current) clearInterval(timer.current);
      setPhase("idle");
      const text = srText.current.trim();
      if (!cancelled.current && text) onTranscript(text);
      setLive("");
    };
    try {
      r.start();
    } catch {
      return setError("Could not start speech recognition. Please try again.");
    }
    sr.current = r;
    setSecs(0);
    setPhase("recording");
    timer.current = setInterval(() => setSecs((s) => (s + 1 >= MAX_SECONDS ? (r.stop(), s + 1) : s + 1)), 1000);
  }

  async function upload(blob: Blob) {
    setPhase("uploading");
    setError(null);
    try {
      const form = new FormData();
      form.set("audio", blob, "rec");
      form.set("language", language);
      const out = await api<{ transcript: string }>("/speech/transcribe", { method: "POST", form });
      if (!out.transcript.trim()) setError("We could not hear any speech. Please try again.");
      else onTranscript(out.transcript.trim());
    } catch (e) {
      const err = e as ApiError;
      if (err.code === "provider_unavailable" && recognitionCtor()) {
        browserSttPreferred = true;
        setMode("browser");
        setCanRetry(false);
        setError("The speech service is not running, so I switched to your browser's speech recognition. Press Record answer and speak again.");
      } else setError(err.code === "provider_unavailable" ? "Speech recognition is not running right now. You can type your answer instead." : err.message);
    } finally {
      setPhase("idle");
    }
  }

  async function start() {
    setError(null);
    if (!consented) return setAskConsent(true);
    if (mode === "browser") return startBrowser();
    if (!navigator.mediaDevices?.getUserMedia || !pickMime()) return setError("Recording is not supported in this browser. Please type your answer instead.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime()!;
      const r = new MediaRecorder(stream, { mimeType: mime });
      chunks.current = [];
      cancelled.current = false;
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timer.current) clearInterval(timer.current);
        if (cancelled.current) return setPhase("idle");
        last.current = new Blob(chunks.current, { type: mime.split(";")[0] });
        setCanRetry(true);
        void upload(last.current);
      };
      r.start();
      rec.current = r;
      setSecs(0);
      setPhase("recording");
      timer.current = setInterval(() => setSecs((s) => (s + 1 >= MAX_SECONDS ? (r.state === "recording" && r.stop(), s + 1) : s + 1)), 1000);
    } catch {
      setError("Microphone access was blocked. Allow it in your browser settings, or type your answer instead.");
    }
  }

  async function accept() {
    try {
      await api("/me/consent", { method: "PATCH", json: { audioConsent: true } });
      setConsented(true);
      setAskConsent(false);
      onConsent?.();
    } catch (e) {
      setAskConsent(false);
      setError((e as Error).message);
    }
  }

  const mmss = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
        {phase === "idle" && (
          <Button variant="contained" startIcon={<MicOutlined />} onClick={start}>
            Record answer
          </Button>
        )}
        {phase === "recording" && (
          <>
            <Button variant="contained" color="error" startIcon={<StopCircleOutlined />} onClick={() => (mode === "browser" ? sr.current?.stop() : rec.current?.stop())}>
              {mode === "browser" ? "Stop" : "Stop and send"}
            </Button>
            <Button
              onClick={() => {
                cancelled.current = true;
                if (mode === "browser") sr.current?.abort();
                else rec.current?.stop();
              }}
            >
              Cancel
            </Button>
            <Box role="timer" aria-live="off" sx={{ display: "flex", alignItems: "center", gap: 1, px: 1.5, height: 34, borderRadius: 100, border: 1, borderColor: "divider", bgcolor: "paperRaised" }}>
              <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "error.main", boxShadow: "0 0 0 0 rgba(179,38,30,.5)", animation: "kl-rec 1.4s infinite", "@keyframes kl-rec": { "0%": { boxShadow: "0 0 0 0 rgba(179,38,30,.45)" }, "70%": { boxShadow: "0 0 0 8px rgba(179,38,30,0)" }, "100%": { boxShadow: "0 0 0 0 rgba(179,38,30,0)" } } }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Recording <span className="mono">{mmss}</span>
              </Typography>
            </Box>
          </>
        )}
        {phase === "uploading" && <Spinner label="Turning your speech into text…" />}
      </Stack>
      {phase === "recording" && mode === "browser" && live && (
        <Typography className="serif" color="text.secondary" aria-live="polite" sx={{ fontSize: 19, lineHeight: 1.35 }}>
          {live}
        </Typography>
      )}
      {mode === "browser" && phase === "idle" && (
        <Typography variant="caption" color="text.secondary">
          Using your browser&apos;s speech recognition (Chrome and Edge send the audio to their own speech service).
        </Typography>
      )}
      {error && (
        <Alert
          severity="warning"
          action={
            canRetry && (
              <Button color="inherit" size="small" onClick={() => upload(last.current!)}>
                Retry
              </Button>
            )
          }
        >
          {error}
        </Alert>
      )}
      <Dialog open={askConsent} onClose={() => setAskConsent(false)}>
        <DialogTitle sx={{ fontWeight: 800, letterSpacing: "-0.03em", fontSize: 24 }}>
          Use your <em className="serif" style={{ color: "var(--mui-palette-primary-main)" }}>microphone?</em>
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Your recording is sent to our speech service, converted to text and immediately discarded. We do not keep your audio or use it to train models. You can change this in Profile at any time.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAskConsent(false)}>Not now</Button>
          <Button variant="contained" onClick={accept}>
            Allow
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
