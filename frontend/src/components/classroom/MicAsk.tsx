"use client";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MicRounded from "@mui/icons-material/MicRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import { useReducedMotion } from "motion/react";
import MicConsent from "@/components/talk/MicConsent";
import { useVoiceTurn, type VoiceLang } from "@/lib/voice";

/**
 * "Speak your question": one tap, then talk in English, Kannada or Telugu (the language is detected for you).
 * Listening stops by itself when it goes quiet. The recognised text goes to `onText`.
 */
export default function MicAsk({ audioConsent, onText, disabled, label = "Speak your question", dark }: { audioConsent: boolean; onText: (text: string, language: VoiceLang) => void; disabled?: boolean; label?: string; dark?: boolean }) {
  const reduce = useReducedMotion();
  const [granted, setConsented] = useState(false);
  const consented = audioConsent || granted;
  const [askConsent, setAskConsent] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const idleRef = useRef<() => void>(() => {});
  const voice = useVoiceTurn({
    onFinal: (t, info) => {
      setNote(null);
      onText(t, info.language);
    },
    onIdle: () => idleRef.current(),
  });
  useEffect(() => {
    idleRef.current = () => setNote("I stopped listening because it was quiet. Tap the mic to try again.");
  });
  const { release } = voice;
  useEffect(() => () => release(), [release]);

  if (!voice.supported) return null;

  const status = voice.transcribing ? "Understanding…" : voice.speaking ? "Hearing you" : voice.listening ? "Listening: speak now" : null;

  function tap() {
    if (voice.listening) return voice.stop();
    if (voice.transcribing) return;
    setNote(null);
    if (!consented) return setAskConsent(true);
    void voice.start();
  }

  const accent = dark ? "#e29358" : "#b45f2b";
  return (
    <Box>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
        <Button
          variant={voice.listening ? "contained" : "outlined"}
          onClick={tap}
          disabled={disabled || voice.transcribing}
          startIcon={voice.listening ? <StopRounded /> : <MicRounded />}
          aria-label={voice.listening ? "Stop listening" : label}
          aria-pressed={voice.listening}
          sx={{
            minHeight: 52,
            px: 2.5,
            borderRadius: 999,
            fontWeight: 750,
            fontSize: 16,
            textTransform: "none",
            ...(voice.listening && !reduce ? { animation: "kl-mic 1.4s ease-in-out infinite", "@keyframes kl-mic": { "50%": { boxShadow: "0 0 0 8px rgba(180,95,43,.18)" } } } : {}),
          }}
        >
          {voice.listening ? "Tap to stop" : label}
        </Button>
        {status && (
          <Box role="status" aria-live="polite" sx={{ display: "inline-flex", alignItems: "center", gap: 1, px: 1.5, minHeight: 36, borderRadius: 999, bgcolor: dark ? "rgba(255,255,255,.1)" : "rgba(180,95,43,.1)" }}>
            <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: accent, opacity: voice.speaking ? 1 : 0.6 }} />
            <Typography sx={{ fontSize: 14, fontWeight: 650, color: dark ? "#f4eee4" : "#1b1511" }}>{status}</Typography>
          </Box>
        )}
      </Stack>
      {!status && !voice.error && !note && (
        <Typography sx={{ fontSize: 13, mt: 0.75, color: dark ? "#cdbdaa" : "text.secondary" }}>
          Say it in English, <span lang="kn" className="kn">ಕನ್ನಡ</span> or <span lang="te" className="te">తెలుగు</span>. No need to choose.
        </Typography>
      )}
      {(voice.error || note) && (
        <Typography role="alert" sx={{ fontSize: 13.5, mt: 0.75, color: dark ? "#f0b48c" : "error.main" }}>
          {voice.error ?? note}
        </Typography>
      )}
      <MicConsent
        open={askConsent}
        onClose={() => setAskConsent(false)}
        onAllowed={() => {
          setConsented(true);
          setAskConsent(false);
          void voice.start();
        }}
        onError={(m) => voice.setError(m)}
      />
    </Box>
  );
}
