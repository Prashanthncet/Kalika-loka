"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import KeyboardOutlined from "@mui/icons-material/KeyboardOutlined";
import MicRounded from "@mui/icons-material/MicRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import { speak, stopSpeaking } from "@/components/ListenButton";
import { diff, TargetLine } from "@/components/speak/SpeakSession";
import MicConsent from "@/components/talk/MicConsent";
import { api, ApiError } from "@/lib/client";
import { useSpeechRecognition } from "@/lib/speech";
import { NATIVE, type CheckResult, type MissionLang, type MissionPhrase, type MissionState } from "./types";

const GREEN = "#1b7f4b";
const POP_MS = 1100; // how long "Perfect!" stays before the next phrase slides in

function ListenBig({ text }: { text: string }) {
  return (
    <Button
      variant="tonal"
      startIcon={<VolumeUpRounded />}
      onClick={() => {
        stopSpeaking();
        void speak(text, "en");
      }}
      sx={{ minHeight: 48, borderRadius: 999, px: 2.5, textTransform: "none", fontWeight: 700, fontSize: 16 }}
    >
      Listen
    </Button>
  );
}

/** One "say after me" card. Keyed by phrase index, so its tries and feedback reset for every phrase. */
function PhraseCard({
  phrase,
  index,
  total,
  doneCount,
  lang,
  consent,
  askConsent,
  autoPlay,
  onInteract,
  onMission,
}: {
  phrase: MissionPhrase;
  index: number;
  total: number;
  doneCount: number;
  lang: MissionLang;
  consent: boolean;
  askConsent: () => void;
  autoPlay: boolean;
  onInteract: () => void;
  onMission: (m: MissionState) => void;
}) {
  const reduce = useReducedMotion();
  const [fb, setFb] = useState<{ ok: true } | { ok: false; said: string; expected: string } | null>(null);
  const [fails, setFails] = useState(0);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sr = useSpeechRecognition({ lang: "en-IN", silenceMs: 1400, noSpeechMs: 8000, onFinal: (t) => void check(t) });

  const [playOnMount] = useState(autoPlay); // only the next phrase after a success plays by itself
  const played = useRef(false); // StrictMode runs effects twice in development
  useEffect(() => {
    if (playOnMount && !played.current) {
      played.current = true;
      void speak(phrase.en, "en");
    }
  }, [playOnMount, phrase.en]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function check(said: string) {
    const s = said.trim();
    if (!s || busy || fb?.ok) return;
    onInteract();
    setBusy(true);
    setError(null);
    try {
      const r = await api<CheckResult>("/mission/today/check", { method: "POST", json: { index, said: s } });
      if (r.ok) {
        setFb({ ok: true });
        setText("");
        timer.current = setTimeout(() => onMission(r.mission), POP_MS);
      } else {
        setFb({ ok: false, said: s, expected: r.expected || phrase.en });
        setFails((f) => f + 1);
        onMission(r.mission);
      }
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  async function skip() {
    if (busy) return;
    sr.abort();
    setBusy(true);
    setError(null);
    try {
      const r = await api<CheckResult>("/mission/today/check", { method: "POST", json: { index, skip: true } });
      onMission(r.mission);
    } catch (e) {
      setError(e as ApiError);
      setBusy(false);
    }
  }

  function micClick() {
    if (sr.listening) return sr.stop();
    if (!consent) return askConsent();
    onInteract();
    stopSpeaking();
    setFb((f) => (f?.ok ? f : null));
    sr.start();
  }

  const ok = fb?.ok === true;
  const bad = fb && !fb.ok ? fb : null;
  const showTyping = typing || !sr.supported;

  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      sx={{
        position: "relative",
        p: { xs: 2, sm: 3.5 },
        borderRadius: "28px",
        bgcolor: "background.paper",
        border: 2,
        borderColor: ok ? GREEN : bad ? "primary.main" : "divider",
        boxShadow: "0 24px 50px -36px rgba(40,22,10,.55)",
        transition: "border-color 200ms",
        textAlign: "center",
      }}
    >
      {/* phrase dots */}
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: { xs: 2, sm: 2.5 }, gap: 1 }}>
        <Stack direction="row" spacing={0.75} aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <Box
              key={i}
              component={motion.span}
              animate={{ width: i === index ? 22 : 8, opacity: i < doneCount || i === index ? 1 : 0.35 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              sx={{ display: "block", height: 8, borderRadius: 8, bgcolor: i < doneCount && i !== index ? GREEN : "primary.main" }}
            />
          ))}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 650 }}>
          {index + 1} of {total}
        </Typography>
      </Stack>

      <Typography component="h2" lang="en" sx={{ fontSize: { xs: 26, sm: 36 }, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.2, overflowWrap: "anywhere" }}>
        {phrase.en}
      </Typography>
      {phrase.native && (
        <Typography className={lang} lang={lang} sx={{ mt: 1, fontSize: { xs: 17, sm: 19 }, color: "text.secondary", lineHeight: 1.5, overflowWrap: "anywhere" }}>
          {phrase.native}
        </Typography>
      )}
      <Box sx={{ mt: 2 }}>
        <ListenBig text={phrase.en} />
      </Box>

      {/* mic */}
      <Box sx={{ mt: { xs: 3, sm: 3.5 }, display: "grid", placeItems: "center" }}>
        {sr.supported ? (
          <Box sx={{ position: "relative", width: 88, height: 88, display: "grid", placeItems: "center" }}>
            {sr.listening && !reduce && (
              <Box
                aria-hidden
                component={motion.span}
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.6, opacity: 0 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                sx={{ position: "absolute", inset: 0, borderRadius: "50%", bgcolor: "primary.main" }}
              />
            )}
            <IconButton
              component={motion.button}
              nativeButton
              whileTap={{ scale: 0.88 }}
              whileHover={{ scale: 1.05 }}
              onClick={micClick}
              disabled={busy || ok}
              aria-label={sr.listening ? "Stop listening" : "Tap and say it"}
              sx={{
                width: 88,
                height: 88,
                bgcolor: sr.listening ? "error.main" : "primary.main",
                color: "primary.contrastText",
                boxShadow: "0 14px 30px -14px rgba(185,95,40,.8)",
                "&:hover": { bgcolor: sr.listening ? "error.dark" : "primary.dark" },
                "&.Mui-disabled": { bgcolor: "surfaceContainerHigh", color: "text.disabled" },
              }}
            >
              {sr.listening ? <StopRounded sx={{ fontSize: 40 }} /> : <MicRounded sx={{ fontSize: 40 }} />}
            </IconButton>
          </Box>
        ) : null}
        <Typography aria-live="polite" sx={{ mt: 1.25, minHeight: 24, fontWeight: 650, color: sr.listening ? "primary.main" : "text.secondary", fontStyle: sr.interim ? "italic" : "normal", overflowWrap: "anywhere" }}>
          {busy ? "Checking…" : sr.listening ? sr.interim || "Listening… say it now" : sr.supported ? "Tap the mic and say it" : "Type the sentence below"}
        </Typography>
      </Box>

      {sr.error && (
        <Alert severity="warning" onClose={() => sr.setError(null)} sx={{ mt: 1.5, textAlign: "left" }}>
          {sr.error}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mt: 1.5, textAlign: "left" }}>
          {error.message}
        </Alert>
      )}

      {/* feedback */}
      <AnimatePresence mode="wait" initial={false}>
        {ok && (
          <Box
            key="ok"
            role="status"
            component={motion.div}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            sx={{ mt: 2, mx: "auto", display: "inline-flex", alignItems: "center", gap: 1, px: 2.5, py: 1.25, borderRadius: 999, bgcolor: "rgba(27,127,75,.12)", color: GREEN }}
          >
            <Box component={motion.span} initial={reduce ? false : { rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14, delay: 0.05 }} sx={{ width: 32, height: 32, borderRadius: "50%", bgcolor: GREEN, color: "#fff", display: "grid", placeItems: "center" }}>
              <CheckRounded />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 20, color: "inherit" }}>Perfect!</Typography>
            <Typography className={lang} lang={lang} sx={{ fontWeight: 600, color: "inherit", display: { xs: "none", sm: "inline" } }}>
              {NATIVE[lang].perfect}
            </Typography>
          </Box>
        )}
        {bad && (
          <Box key={`bad-${fails}`} role="status" component={motion.div} initial={{ opacity: 0 }} animate={reduce ? { opacity: 1 } : { opacity: 1, x: [0, -8, 8, -4, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} sx={{ mt: 2, p: 2, borderRadius: "20px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", textAlign: "left" }}>
            <Typography sx={{ fontWeight: 800, fontSize: 18, color: "inherit" }}>
              Almost — try again{" "}
              <Box component="span" className={lang} lang={lang} sx={{ fontWeight: 600, fontSize: 15, opacity: 0.85 }}>
                · {NATIVE[lang].almost}
              </Box>
            </Typography>
            <Typography variant="caption" sx={{ display: "block", mt: 1, color: "inherit", opacity: 0.8 }}>
              You said
            </Typography>
            <Typography sx={{ overflowWrap: "anywhere", lineHeight: 1.6, color: "text.primary" }}>
              {diff(bad.said, bad.expected).said.map((x, i) => (
                <Box key={i} component="span" sx={x.bad ? { textDecoration: "line-through", color: "error.main" } : undefined}>
                  {x.w}{" "}
                </Box>
              ))}
            </Typography>
            <Typography variant="caption" sx={{ display: "block", mt: 1, color: "inherit", opacity: 0.8 }}>
              Say
            </Typography>
            <Box sx={{ color: "text.primary" }}>
              <TargetLine said={bad.said} target={bad.expected} size={19} />
            </Box>
            {fails >= 2 && (
              <Button startIcon={<SkipNextRounded />} onClick={() => void skip()} disabled={busy} color="inherit" sx={{ mt: 1, ml: -1, minHeight: 44, textTransform: "none", fontWeight: 700 }}>
                Skip this one
              </Button>
            )}
          </Box>
        )}
      </AnimatePresence>

      {/* typing fallback */}
      {sr.supported && (
        <Button startIcon={<KeyboardOutlined />} onClick={() => setTyping((v) => !v)} aria-expanded={typing} sx={{ mt: 2, minHeight: 44, textTransform: "none", color: "text.secondary" }}>
          {typing ? "Hide keyboard" : "Type instead"}
        </Button>
      )}
      {showTyping && (
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            void check(text);
          }}
          sx={{ display: "flex", gap: 1, alignItems: "center", mt: 1.5 }}
        >
          <Box
            component="input"
            value={text}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText(e.target.value)}
            placeholder="Type the sentence"
            aria-label="Type the sentence"
            autoComplete="off"
            maxLength={300}
            disabled={ok}
            sx={{ flex: 1, minWidth: 0, height: 48, border: 1, borderColor: "divider", borderRadius: "16px", px: 1.75, font: "inherit", fontSize: 16, bgcolor: "background.default", color: "text.primary", outline: 0, "&:focus": { borderColor: "primary.main" } }}
          />
          <IconButton type="submit" aria-label="Check" disabled={busy || ok || !text.trim()} sx={{ width: 48, height: 48, flexShrink: 0, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" } }}>
            <ArrowUpwardRounded />
          </IconButton>
        </Box>
      )}
    </Box>
  );
}

/** Step 1: five short phrases. Say each one (or type it); a correct one moves on by itself. */
export default function Warmup({ mission, audioConsent, onMission }: { mission: MissionState; audioConsent: boolean; onMission: (m: MissionState) => void }) {
  const [granted, setGranted] = useState(false);
  const consent = granted || audioConsent; // /me may arrive after this mounts
  const [ask, setAsk] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const idx = mission.phrases.findIndex((p) => !p.done);
  const doneCount = mission.phrases.filter((p) => p.done).length;
  const phrase = idx >= 0 ? mission.phrases[idx] : null;

  return (
    <Box>
      <AnimatePresence mode="wait" initial={false}>
        {phrase && (
          <PhraseCard
            key={idx}
            phrase={phrase}
            index={idx}
            total={mission.phrases.length}
            doneCount={doneCount}
            lang={mission.lang}
            consent={consent}
            askConsent={() => setAsk(true)}
            autoPlay={interacted}
            onInteract={() => setInteracted(true)}
            onMission={onMission}
          />
        )}
      </AnimatePresence>
      <MicConsent
        open={ask}
        onClose={() => setAsk(false)}
        onAllowed={() => {
          setGranted(true);
          setAsk(false);
        }}
        onError={() => setAsk(false)}
      />
    </Box>
  );
}
