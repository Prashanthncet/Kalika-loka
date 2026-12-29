"use client";
import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseRounded from "@mui/icons-material/CloseRounded";
import MicRounded from "@mui/icons-material/MicRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import MicConsent from "@/components/talk/MicConsent";
import { useVoiceTurn } from "@/lib/voice";

/**
 * One-shot voice input (Pronounce, Interview, Debate, Translate): tap Speak, talk, and it stops by itself
 * when you go quiet. The language (English, Kannada or Telugu) is detected automatically and the text is
 * handed to `onTranscript` unchanged. Same pill look as the Live button on Talk.
 * `language` is accepted for older call sites; detection makes it unnecessary.
 */
export default function Recorder({
  onTranscript,
  audioConsent,
  onConsent,
  label = "Speak",
}: {
  onTranscript: (text: string) => void;
  language?: "en" | "kn";
  audioConsent: boolean;
  onConsent?: () => void;
  /** Idle button text. */
  label?: string;
}) {
  const [consented, setConsented] = useState(audioConsent);
  const [askConsent, setAskConsent] = useState(false);
  const [secs, setSecs] = useState(0);
  const orb = useRef<HTMLDivElement>(null);
  const voice = useVoiceTurn({ onFinal: (t) => onTranscript(t), idleMs: 15_000 });
  const allowed = consented || audioConsent;

  // Elapsed time while listening.
  useEffect(() => {
    if (!voice.listening) return;
    const t0 = Date.now();
    const id = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => {
      clearInterval(id);
      setSecs(0);
    };
  }, [voice.listening]);

  // The orb breathes with your voice (skipped for reduced motion).
  useEffect(() => {
    if (!voice.listening || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const tick = () => {
      if (orb.current) orb.current.style.transform = `scale(${1 + voice.level.current * 0.7})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [voice.listening, voice.level]);

  function start() {
    voice.setError(null);
    if (!allowed) return setAskConsent(true);
    void voice.start();
  }

  if (!voice.supported)
    return (
      <Typography variant="body2" color="text.secondary">
        Voice input is not available in this browser. Please type instead.
      </Typography>
    );

  const mmss = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const active = voice.listening || voice.transcribing;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "stretch" }}>
      {!active && (
        <Button
          onClick={start}
          startIcon={<MicRounded />}
          aria-label={label}
          sx={{ alignSelf: "flex-start", minHeight: 44, borderRadius: 999, px: 2.5, textTransform: "none", fontWeight: 700, color: "primary.contrastText", bgcolor: "primary.main", "&:hover": { bgcolor: "primary.dark" } }}
        >
          {label}
        </Button>
      )}

      {active && (
        <Box
          role="status"
          sx={{ display: "flex", alignItems: "center", gap: 1.25, pl: 1.25, pr: 0.75, py: 0.75, minHeight: 56, borderRadius: 999, bgcolor: "surfaceContainer", border: 1, borderColor: "primary.main", maxWidth: 420 }}
        >
          <Box sx={{ width: 40, height: 40, flexShrink: 0, display: "grid", placeItems: "center" }}>
            {voice.transcribing ? (
              <CircularProgress size={26} aria-label="Understanding you" />
            ) : (
              <Box ref={orb} aria-hidden sx={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#4285f4,#9b72cb 55%,#d96570)", transition: "transform 90ms linear", "@media (prefers-reduced-motion: no-preference)": { animation: voice.speaking ? "none" : "klRecPulse 1.8s ease-in-out infinite" }, "@keyframes klRecPulse": { "0%,100%": { opacity: 0.75 }, "50%": { opacity: 1 } } }} />
            )}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography aria-live="polite" noWrap sx={{ fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>
              {voice.transcribing ? "Understanding…" : voice.speaking ? "Hearing you" : "Listening…"}
            </Typography>
            <Typography noWrap variant="body2" color="text.secondary" sx={{ lineHeight: 1.25 }}>
              {voice.transcribing ? "One moment" : voice.speaking ? "Stops when you pause" : <span>Say it in English, ಕನ್ನಡ or తెలుగు · <span className="mono" role="timer">{mmss}</span></span>}
            </Typography>
          </Box>
          {voice.listening && (
            <>
              <IconButton onClick={() => voice.abort()} aria-label="Cancel recording" sx={{ width: 44, height: 44, color: "text.secondary" }}>
                <CloseRounded />
              </IconButton>
              <IconButton onClick={() => voice.stop()} aria-label="Stop and use what I said" sx={{ width: 44, height: 44, color: "primary.contrastText", bgcolor: "primary.main", "&:hover": { bgcolor: "primary.dark" } }}>
                <StopRounded />
              </IconButton>
            </>
          )}
        </Box>
      )}

      {voice.error && !active && (
        <Alert
          severity="warning"
          onClose={() => voice.setError(null)}
          action={
            <Button color="inherit" size="small" onClick={start} sx={{ whiteSpace: "nowrap", minHeight: 44 }}>
              Try again
            </Button>
          }
        >
          {voice.error}
        </Alert>
      )}

      <MicConsent
        open={askConsent}
        onClose={() => setAskConsent(false)}
        onAllowed={() => {
          setConsented(true);
          setAskConsent(false);
          onConsent?.();
          void voice.start();
        }}
        onError={(m) => voice.setError(m)}
      />
    </Box>
  );
}
