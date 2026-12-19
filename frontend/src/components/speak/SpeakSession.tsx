"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import KeyboardOutlined from "@mui/icons-material/KeyboardOutlined";
import LightbulbOutlined from "@mui/icons-material/LightbulbOutlined";
import MicRounded from "@mui/icons-material/MicRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import TranslateRounded from "@mui/icons-material/TranslateRounded";
import ListenButton, { speak, stopSpeaking, waitUntilSilent } from "@/components/ListenButton";
import MicConsent from "@/components/talk/MicConsent";
import { ErrorRetry, LoadingBlock, Tag, Thinking } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { useStream } from "@/lib/stream";
import { useVoiceTurn, type VoiceLang } from "@/lib/voice";
import ReportCard from "./ReportCard";
import { categoryLabel, personaRole, type Report, type SessionScenario } from "./types";

type Lang = "kn" | "te";
const LANGS: { code: Lang; native: string }[] = [
  { code: "kn", native: "ಕನ್ನಡ" },
  { code: "te", native: "తెలుగు" },
];
const LANG_KEY = "kl_speak_lang";
const AUTO_KEY = "kl_speak_autotranslate";
const READ_KEY = "kl_speak_readaloud";

/** What the turn endpoint sends back (see backend speaking/sessions/[id]/turn). */
type TurnReply = {
  reply: string;
  retry?: boolean;
  released?: "correct" | "skipped";
  kind?: "fix" | "english";
  target?: string;
  original?: string;
  attempts?: number;
  native_hint?: string;
  why?: string;
  recorded?: number;
};
type Fix = { kind: "fix" | "english"; target: string; original: string; hint: string; why: string };
type UiTurn =
  | { role: "assistant"; text: string }
  | { role: "user"; text: string; status?: "fix" | "retry" | "correct"; target?: string; spokenLang?: "kn" | "te" }
  | { role: "fix"; fix: Fix };

/* ---------- word diff: what to strike out and what to add ---------- */
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export function diff(said: string, target: string) {
  const a = said.split(/\s+/).filter(Boolean);
  const b = target.split(/\s+/).filter(Boolean);
  const m: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) m[i][j] = clean(a[i]) === clean(b[j]) ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
  const keptA = new Set<number>();
  const keptB = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (clean(a[i]) === clean(b[j])) (keptA.add(i), keptB.add(j), i++, j++);
    else if (m[i + 1][j] >= m[i][j + 1]) i++;
    else j++;
  }
  return { said: a.map((w, i) => ({ w, bad: !keptA.has(i) })), target: b.map((w, j) => ({ w, add: !keptB.has(j) })) };
}

function SaidLine({ said, target }: { said: string; target: string }) {
  const d = diff(said, target);
  return (
    <Typography sx={{ overflowWrap: "anywhere", lineHeight: 1.7 }}>
      {d.said.map((x, i) => (
        <Box key={i} component="span" sx={x.bad ? { textDecoration: "line-through", color: "error.main", bgcolor: "rgba(211,47,47,.08)", px: 0.25, borderRadius: 0.5 } : undefined}>
          {x.w}{" "}
        </Box>
      ))}
    </Typography>
  );
}
export function TargetLine({ said, target, size = 20 }: { said: string; target: string; size?: number }) {
  const d = diff(said, target);
  return (
    <Typography sx={{ fontSize: size, fontWeight: 700, lineHeight: 1.45, overflowWrap: "anywhere" }}>
      {d.target.map((x, i) => (
        <Box key={i} component="span" sx={x.add ? { color: "#1b7f4b", bgcolor: "rgba(27,127,75,.12)", px: 0.4, borderRadius: 1 } : undefined}>
          {x.w}{" "}
        </Box>
      ))}
    </Typography>
  );
}

/* ---------- translation of a partner line into Kannada/Telugu (cached per line) ---------- */
const cache = new Map<string, string>();
function Translation({ text, lang }: { text: string; lang: Lang }) {
  const key = `${lang}:${text}`;
  const [out, setOut] = useState<string | null>(cache.get(key) ?? null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (cache.has(key)) return;
    let live = true;
    api<{ translated: string }>("/translate/english", { method: "POST", json: { text, lang } })
      .then((r) => {
        cache.set(key, r.translated);
        if (live) setOut(r.translated);
      })
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, [key, text, lang]);
  return (
    <Typography className={lang} lang={lang} variant="body2" color="text.secondary" sx={{ mt: 0.75, pt: 0.75, borderTop: 1, borderColor: "divider", overflowWrap: "anywhere" }}>
      {out ?? (err ? "Could not translate right now." : "Translating…")}
    </Typography>
  );
}

function PartnerLine({ text, initial, lang, auto }: { text: string; initial: string; lang: Lang; auto: boolean }) {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);
  const open = auto || show;
  return (
    <Stack component={motion.div} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} direction="row" spacing={1.25} sx={{ alignSelf: "flex-start", maxWidth: { xs: "94%", sm: "80%" } }}>
      <Avatar aria-hidden sx={{ width: 34, height: 34, bgcolor: "primary.main", color: "#fff", fontWeight: 800, fontSize: 15, mt: 0.25 }}>
        {initial}
      </Avatar>
      <Box sx={{ minWidth: 0, px: 2, py: 1.25, borderRadius: "6px 20px 20px 20px", bgcolor: "background.paper", border: 1, borderColor: "divider" }}>
        <Typography sx={{ fontSize: 16.5, lineHeight: 1.55, overflowWrap: "anywhere" }}>{text}</Typography>
        {open && <Translation key={lang} text={text} lang={lang} />}
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, ml: -1, alignItems: "center" }}>
          <ListenButton text={text} compact label="Listen" />
          {!auto && (
            <Button size="small" startIcon={<TranslateRounded sx={{ fontSize: 18 }} />} onClick={() => setShow((v) => !v)} sx={{ minHeight: 44, textTransform: "none" }} aria-expanded={show}>
              {show ? "Hide" : LANGS.find((l) => l.code === lang)!.native}
            </Button>
          )}
        </Stack>
      </Box>
    </Stack>
  );
}

function MyLine({ text, status, spokenLang }: { text: string; status?: "fix" | "retry" | "correct"; spokenLang?: "kn" | "te" }) {
  const reduce = useReducedMotion();
  return (
    <Stack component={motion.div} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} spacing={0.5} sx={{ alignSelf: "flex-end", alignItems: "flex-end", maxWidth: { xs: "88%", sm: "76%" } }}>
      <Box sx={{ px: 2, py: 1.25, borderRadius: "20px 20px 6px 20px", bgcolor: status === "correct" ? "rgba(27,127,75,.14)" : "surfaceContainerHigh", border: status === "correct" ? "1px solid rgba(27,127,75,.4)" : "none" }}>
        <Typography sx={{ fontSize: 16.5, lineHeight: 1.55, overflowWrap: "anywhere" }}>{text}</Typography>
      </Box>
      {spokenLang && (
        <Typography variant="caption" color="text.secondary">
          You spoke{" "}
          <Box component="span" className={spokenLang} lang={spokenLang} sx={{ fontWeight: 700 }}>
            {spokenLang === "kn" ? "ಕನ್ನಡ" : "తెలుగు"}
          </Box>
        </Typography>
      )}
      {status === "correct" && (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "#1b7f4b" }} component={motion.div} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <CheckCircleRounded sx={{ fontSize: 18 }} />
          <Typography variant="caption" sx={{ fontWeight: 700, color: "inherit" }}>
            Perfect! Well said.
          </Typography>
        </Stack>
      )}
      {status === "retry" && (
        <Typography variant="caption" color="error.main" sx={{ fontWeight: 600 }}>
          Not quite yet. Look at the green words and try again.
        </Typography>
      )}
    </Stack>
  );
}

/** The correction, shown visually and explained in the learner's own language. The scene waits until it is said. */
function FixCard({ fix, lang }: { fix: Fix; lang: Lang }) {
  const english = fix.kind === "english";
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      sx={{ alignSelf: "stretch", p: { xs: 2, sm: 2.5 }, borderRadius: "22px", bgcolor: "background.paper", border: 2, borderColor: "primary.main", boxShadow: "0 18px 40px -28px rgba(40,22,10,.5)" }}
    >
      <Typography variant="overline" color="primary.main" sx={{ lineHeight: 1.3 }}>
        {english ? "Say it in English" : "Let's fix this first"}
      </Typography>
      {!english && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            You said
          </Typography>
          <SaidLine said={fix.original} target={fix.target} />
        </Box>
      )}
      <Box sx={{ mt: 1.25 }}>
        <Typography variant="caption" color="text.secondary">
          {english ? "In English, say" : "Correct way"}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>{english ? <Typography sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.45, overflowWrap: "anywhere" }}>{fix.target}</Typography> : <TargetLine said={fix.original} target={fix.target} />}</Box>
          <ListenButton text={fix.target} compact label="Hear the correct sentence" />
        </Stack>
      </Box>
      {fix.hint && (
        <Typography className={lang} lang={lang} sx={{ mt: 1.5, p: 1.5, borderRadius: "14px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", lineHeight: 1.6, overflowWrap: "anywhere" }}>
          {fix.hint}
        </Typography>
      )}
      {fix.why && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {fix.why}
        </Typography>
      )}
      <Typography sx={{ mt: 1.5, fontWeight: 700 }}>🎤 Now you say it. The conversation continues when you get it right.</Typography>
    </Box>
  );
}

const firstSentence = (s: string) => (s.split(/(?<=[.!?])\s/)[0] ?? s).replace(/[.;]\s*$/, "");

export default function SpeakSession({ scenarioId, audioConsent, supportLanguage, onExit }: { scenarioId: string; audioConsent: boolean; supportLanguage?: string; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [sid, setSid] = useState<string | null>(null);
  const [sc, setSc] = useState<SessionScenario | null>(null);
  const [turns, setTurns] = useState<UiTurn[]>([]);
  const [pending, setPending] = useState<{ target: string; attempts: number } | null>(null);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [ending, setEnding] = useState(false);
  const [showPhrases, setShowPhrases] = useState(false);
  const [lang, setLang] = useState<Lang>(supportLanguage === "te" ? "te" : "kn");
  const [auto, setAuto] = useState(false);
  const [consent, setConsent] = useState(audioConsent);
  const [askConsent, setAskConsent] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  const [paused, setPaused] = useState(false);
  const hf = useRef(false); // hands-free loop on
  const loop = useRef(0); // bumped to cancel any in-flight loop step
  const fails = useRef(0);
  const gotFinal = useRef(false);
  const pausedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readRef = useRef(true);
  const sendRef = useRef<(raw: string, skip?: boolean, spoken?: VoiceLang) => Promise<void>>(async () => {});
  const listenRef = useRef<(replyText?: string) => Promise<void>>(async () => {});
  const stopHfRef = useRef<(msg?: boolean) => void>(() => {});
  const stream = useStream<TurnReply>();
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(-1);

  useEffect(() => {
    const l = localStorage.getItem(LANG_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- saved preferences, read once
    if (l === "kn" || l === "te") setLang(l);
    setAuto(localStorage.getItem(AUTO_KEY) === "on");
    const ra = localStorage.getItem(READ_KEY) !== "off";
    setReadAloud(ra);
    readRef.current = ra;
  }, []);

  useEffect(() => {
    if (started.current === round) return;
    started.current = round;
    api<{ sessionId: string; scenario: SessionScenario; opening: string }>("/speaking/sessions", { method: "POST", json: { scenarioId } })
      .then((s) => {
        setSid(s.sessionId);
        setSc(s.scenario);
        setTurns([{ role: "assistant", text: s.opening }]);
      })
      .catch((e) => setError(e));
  }, [scenarioId, round]);

  useEffect(() => {
    if (turns.length < 2 && !stream.streaming && !report && !ending) return;
    const t = setTimeout(() => {
      const el = document.scrollingElement;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }, 120);
    return () => clearTimeout(t);
  }, [turns.length, stream.streaming, report, ending]);

  const send = useCallback(
    async (raw: string, skip = false, spoken?: VoiceLang) => {
      const msg = raw.trim();
      if (!sid || (!msg && !skip) || stream.streaming) return;
      setError(null);
      setText("");
      if (!skip) setTurns((t) => [...t, { role: "user", text: msg, spokenLang: spoken === "kn" || spoken === "te" ? spoken : undefined }]);
      const r = await stream.start(`/speaking/sessions/${sid}/turn`, { text: msg || "skip", lang, skip });
      if (!r) {
        if (!skip) {
          setTurns((t) => t.slice(0, -1));
          setText(msg);
        }
        stopHfRef.current();
        return;
      }
      setTurns((t) => {
        const copy = t.slice();
        const lastUser = !skip && copy[copy.length - 1]?.role === "user" ? (copy[copy.length - 1] as Extract<UiTurn, { role: "user" }>) : null;
        if (r.retry && r.target) {
          if ((r.attempts ?? 0) === 0) {
            if (lastUser) copy[copy.length - 1] = { ...lastUser, status: "fix" };
            copy.push({ role: "fix", fix: { kind: r.kind ?? "fix", target: r.target, original: r.original ?? msg, hint: r.native_hint ?? "", why: r.why ?? "" } });
          } else if (lastUser) copy[copy.length - 1] = { ...lastUser, status: "retry", target: r.target };
          return copy;
        }
        if (r.released === "correct" && lastUser) copy[copy.length - 1] = { ...lastUser, status: "correct" };
        if (r.reply) copy.push({ role: "assistant", text: r.reply });
        return copy;
      });
      setPending(r.retry && r.target ? { target: r.target, attempts: r.attempts ?? 0 } : null);
      if (hf.current) void listenRef.current(r.retry ? undefined : r.reply);
    },
    [sid, stream, lang],
  );
  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const sr = useVoiceTurn({
    onFinal: (t, info) => {
      gotFinal.current = true;
      fails.current = 0;
      void sendRef.current(t, false, info.language);
    },
    onIdle: () => stopHfRef.current(true),
    idleMs: 20000,
    silenceMs: 1400,
  });
  const srRef = useRef(sr);
  useEffect(() => {
    srRef.current = sr;
  });

  /** Stop the whole hands-free loop: mic, partner audio and any pending restart. */
  const stopHf = useCallback((showPaused = false) => {
    hf.current = false;
    loop.current++;
    setHandsFree(false);
    srRef.current.abort();
    stopSpeaking();
    if (showPaused) {
      setPaused(true);
      if (pausedTimer.current) clearTimeout(pausedTimer.current);
      pausedTimer.current = setTimeout(() => setPaused(false), 12000);
    }
  }, []);
  useEffect(() => {
    stopHfRef.current = stopHf;
  }, [stopHf]);

  /** After a turn: read the partner's reply aloud, wait for silence, then listen again. */
  const listenNext = useCallback(async (replyText?: string) => {
    const my = ++loop.current;
    const live = () => hf.current && loop.current === my;
    if (replyText && readRef.current) {
      try {
        await speak(replyText, "en");
      } catch {
        /* reading aloud is a bonus */
      }
    }
    if (!live()) return;
    await waitUntilSilent();
    if (!live()) return;
    gotFinal.current = false;
    const ok = await srRef.current.start();
    if (!ok && live()) stopHf();
  }, [stopHf]);
  useEffect(() => {
    listenRef.current = listenNext;
  }, [listenNext]);
  // A microphone problem (blocked, missing, sending no sound) ends hands-free mode; the error stays on screen.
  useEffect(() => {
    if (sr.error && /microphone/i.test(sr.error) && hf.current) stopHf();
  }, [sr.error, stopHf]);

  // transcribing ended with no sentence (silence or failure): count it, try again, give up after 3
  const wasTranscribing = useRef(false);
  useEffect(() => {
    if (sr.transcribing) {
      wasTranscribing.current = true;
      return;
    }
    if (!wasTranscribing.current) return;
    wasTranscribing.current = false;
    const t = setTimeout(() => {
      if (!hf.current || gotFinal.current) return;
      fails.current++;
      if (fails.current >= 3) stopHf(true);
      else void listenRef.current();
    }, 500);
    return () => clearTimeout(t);
  }, [sr.transcribing, stopHf]);

  // leave hands-free when the tab has been hidden for a minute, and on unmount
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onVis = () => {
      if (document.hidden) timer = setTimeout(() => stopHfRef.current(), 60000);
      else if (timer) clearTimeout(timer);
    };
    document.addEventListener("visibilitychange", onVis);
    const r = srRef;
    const lp = loop;
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (timer) clearTimeout(timer);
      if (pausedTimer.current) clearTimeout(pausedTimer.current);
      hf.current = false;
      lp.current++;
      r.current.abort();
      r.current.release();
      stopSpeaking();
    };
  }, []);

  function startHf(allowed = false) {
    if (!consent && !allowed) return setAskConsent(true);
    stopSpeaking();
    fails.current = 0;
    setPaused(false);
    hf.current = true;
    setHandsFree(true);
    void listenNext();
  }

  function micClick() {
    if (hf.current) return stopHf();
    startHf();
  }

  async function finish() {
    if (!sid) return;
    stopHf();
    setEnding(true);
    setError(null);
    try {
      setReport((await api<{ summary: Report }>(`/speaking/sessions/${sid}/end`, { method: "POST" })).summary);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setEnding(false);
    }
  }

  function again() {
    stopHf();
    setReport(null);
    setSid(null);
    setTurns([]);
    setPending(null);
    setText("");
    setRound((r) => r + 1);
  }

  const learnerTurns = turns.filter((t) => t.role === "user").length;
  const who = sc ? personaRole(sc.persona) : null;
  const busy = stream.streaming;
  const partner = who?.name === "your partner" ? "Your partner" : (who?.name ?? "Your partner");

  return (
    <Stack spacing={2} sx={{ maxWidth: 820, mx: "auto", width: "100%" }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Button startIcon={<ArrowBackRounded />} onClick={onExit} sx={{ ml: -1, minHeight: 44 }}>
          All scenes
        </Button>
        {!report && (
          <Button variant="tonal" onClick={finish} disabled={busy || ending || learnerTurns === 0} sx={{ minHeight: 44 }}>
            Finish
          </Button>
        )}
      </Stack>

      {!sc && !error && <LoadingBlock rows={2} />}
      {sc && who && (
        <Box sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: "22px", bgcolor: "surfaceContainer", border: 1, borderColor: "divider" }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Avatar sx={{ width: 46, height: 46, bgcolor: "primary.main", color: "#fff", fontWeight: 800, fontSize: 20 }} aria-hidden>
              {who.initial}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="overline" color="text.secondary" sx={{ display: "block", lineHeight: 1.4 }}>
                {categoryLabel(sc.category)} · {label(sc.level)}
              </Typography>
              <Typography component="h1" sx={{ fontWeight: 800, fontSize: { xs: 20, sm: 24 }, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
                {sc.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                {sc.description || `You are talking to ${firstSentence(who.intro)}.`}
              </Typography>
            </Box>
          </Stack>
          {sc.goal && (
            <Stack direction="row" spacing={1} sx={{ mt: 1.5, alignItems: "flex-start" }}>
              <FlagOutlined sx={{ color: "primary.main", fontSize: 20, mt: "2px" }} />
              <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                Goal: {sc.goal}
              </Typography>
            </Stack>
          )}
          <Stack direction="row" sx={{ mt: 1.25, alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            <Stack direction="row" spacing={0.5} role="radiogroup" aria-label="Your language for help">
              {LANGS.map((l) => (
                <Button
                  key={l.code}
                  role="radio"
                  aria-checked={lang === l.code}
                  variant={lang === l.code ? "contained" : "text"}
                  onClick={() => {
                    setLang(l.code);
                    localStorage.setItem(LANG_KEY, l.code);
                  }}
                  sx={{ minHeight: 44, borderRadius: 999, textTransform: "none", fontWeight: 700 }}
                >
                  {l.native}
                </Button>
              ))}
            </Stack>
            <Stack direction="row" sx={{ alignItems: "center" }}>
              <Switch
                checked={auto}
                onChange={(e) => {
                  setAuto(e.target.checked);
                  localStorage.setItem(AUTO_KEY, e.target.checked ? "on" : "off");
                }}
                slotProps={{ input: { "aria-label": "Always translate the partner's lines" } }}
              />
              <Typography variant="body2">Always translate</Typography>
            </Stack>
            {sc.phrases.length > 0 && !report && (
              <Button size="small" startIcon={<LightbulbOutlined />} onClick={() => setShowPhrases((v) => !v)} aria-expanded={showPhrases} sx={{ minHeight: 44, textTransform: "none" }}>
                {showPhrases ? "Hide phrases" : "Useful phrases"}
              </Button>
            )}
          </Stack>
          <Collapse in={showPhrases}>
            <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: "wrap", mt: 1 }}>
              {sc.phrases.map((p) => (
                <Tag key={p}>{p}</Tag>
              ))}
            </Stack>
          </Collapse>
        </Box>
      )}

      <Stack spacing={2} aria-live="polite" sx={{ pt: 1 }}>
        {turns.map((t, i) =>
          t.role === "assistant" ? (
            <PartnerLine key={i} text={t.text} initial={who?.initial ?? "P"} lang={lang} auto={auto} />
          ) : t.role === "user" ? (
            <MyLine key={i} text={t.text} status={t.status} spokenLang={t.spokenLang} />
          ) : (
            <FixCard key={i} fix={t.fix} lang={lang} />
          ),
        )}
        {busy && <Thinking label={pending ? "Checking" : `${partner} is listening`} />}
        {ending && <Thinking label="Writing your report" />}
        {(error || stream.error) && <ErrorRetry error={(error ?? stream.error)!} onRetry={error && !sid ? again : undefined} />}
        <div ref={end} />
      </Stack>

      {report ? (
        <ReportCard report={report} turns={learnerTurns} onAgain={again} onExit={onExit} />
      ) : (
        sid && (
          <Box sx={{ position: "sticky", bottom: { xs: "calc(84px + env(safe-area-inset-bottom))", md: 16 }, zIndex: 2, pt: 1 }}>
            {paused && (
              <Box role="status" sx={{ mb: 1, pl: 2, pr: 0.5, py: 0.5, borderRadius: "16px", bgcolor: "surfaceContainerHigh", display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="body2" sx={{ flex: 1, minWidth: 0, fontWeight: 600 }}>
                  I paused because it was quiet. Tap the mic when you are ready.
                </Typography>
                <Button size="small" onClick={() => setPaused(false)} sx={{ minHeight: 44, textTransform: "none" }}>
                  Dismiss
                </Button>
              </Box>
            )}
            <AnimatePresence>
              {pending && (
                <Box component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} sx={{ mb: 1, px: 2, py: 1, borderRadius: "16px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                  <Typography sx={{ flex: 1, minWidth: 0, color: "inherit", fontWeight: 600, overflowWrap: "anywhere" }}>
                    Say: “{pending.target}”
                  </Typography>
                  {pending.attempts >= 2 && (
                    <Button size="small" color="inherit" startIcon={<SkipNextRounded />} onClick={() => void send("", true)} disabled={busy} sx={{ minHeight: 44, textTransform: "none" }}>
                      Skip for now
                    </Button>
                  )}
                </Box>
              )}
            </AnimatePresence>
            <Box sx={{ p: 1.5, borderRadius: "28px", bgcolor: "surfaceContainer", border: 1, borderColor: handsFree ? "primary.main" : "divider", boxShadow: "0 10px 30px -18px rgba(40,22,10,.45)" }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "center" }}>
                <IconButton aria-label={typing ? "Hide the text box" : "Type instead"} onClick={() => setTyping((v) => !v)} sx={{ width: 48, height: 48 }}>
                  <KeyboardOutlined />
                </IconButton>
                {sr.supported ? (
                  <Button
                    component={motion.button}
                    nativeButton
                    whileTap={{ scale: 0.92 }}
                    variant="contained"
                    onClick={micClick}
                    disabled={!handsFree && busy}
                    color={handsFree ? "error" : "primary"}
                    startIcon={handsFree ? <StopRounded /> : <MicRounded />}
                    sx={{ minHeight: 56, px: { xs: 1.5, sm: 3.5 }, whiteSpace: "nowrap", borderRadius: 999, fontSize: { xs: 15.5, sm: 17 }, fontWeight: 800, textTransform: "none", flex: { xs: 1, sm: "0 0 auto" }, minWidth: 0, maxWidth: 320, lineHeight: 1.2, animation: sr.listening ? "klRing2 1.4s ease-out infinite" : "none", "@keyframes klRing2": { "0%": { boxShadow: "0 0 0 0 rgba(185,95,40,.45)" }, "100%": { boxShadow: "0 0 0 16px rgba(185,95,40,0)" } } }}
                  >
                    <Box component="span" sx={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 0 }}>
                      <span>{handsFree ? "Stop" : pending ? "Say it again" : "Speak in English"}</span>
                      <Box component="span" sx={{ fontSize: 12, fontWeight: 600, opacity: 0.9 }}>
                        {handsFree ? (
                          sr.transcribing ? "Understanding…" : sr.speaking ? "Hearing you…" : sr.listening ? "Listening… tap to stop" : busy ? "Thinking…" : "Partner is speaking"
                        ) : (
                          <>
                            or <span className="kn" lang="kn">ಕನ್ನಡ</span> / <span className="te" lang="te">తెలుగు</span>
                          </>
                        )}
                      </Box>
                    </Box>
                  </Button>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                    Voice is not available in this browser. Type your answer.
                  </Typography>
                )}
                <Box sx={{ width: 48, display: { xs: "none", sm: "block" } }} />
              </Stack>
              <Stack direction="row" sx={{ mt: 0.5, alignItems: "center", justifyContent: "center" }}>
                <Switch
                  size="small"
                  checked={readAloud}
                  onChange={(e) => {
                    setReadAloud(e.target.checked);
                    readRef.current = e.target.checked;
                    localStorage.setItem(READ_KEY, e.target.checked ? "on" : "off");
                    if (!e.target.checked) stopSpeaking();
                  }}
                  slotProps={{ input: { "aria-label": "Read the partner's replies aloud" } }}
                />
                <Typography variant="body2">Read aloud</Typography>
              </Stack>
              {sr.error && (
                <Typography variant="body2" color="error.main" sx={{ mt: 1, textAlign: "center" }}>
                  {sr.error}
                </Typography>
              )}
              <Collapse in={typing || !sr.supported} unmountOnExit>
                <Box
                  component="form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send(text);
                  }}
                  sx={{ display: "flex", gap: 1, alignItems: "flex-end", mt: 1.25 }}
                >
                  <Box
                    component="textarea"
                    rows={1}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        void send(text);
                      }
                    }}
                    placeholder={pending ? "Type the sentence above" : "Type your answer in English"}
                    aria-label="Your answer"
                    maxLength={800}
                    sx={{ flex: 1, minHeight: 44, maxHeight: 120, resize: "none", border: 1, borderColor: "divider", borderRadius: "16px", px: 1.5, py: 1.1, font: "inherit", fontSize: 16, bgcolor: "background.paper", color: "text.primary", outline: 0, "&:focus": { borderColor: "primary.main" } }}
                  />
                  <IconButton type="submit" aria-label="Send" disabled={busy || !text.trim()} sx={{ width: 48, height: 48, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" } }}>
                    <ArrowUpwardRounded />
                  </IconButton>
                </Box>
              </Collapse>
            </Box>
          </Box>
        )
      )}

      <MicConsent
        open={askConsent}
        onClose={() => setAskConsent(false)}
        onAllowed={() => {
          setConsent(true);
          setAskConsent(false);
          startHf(true);
        }}
        onError={(m) => sr.setError(m)}
      />
    </Stack>
  );
}
