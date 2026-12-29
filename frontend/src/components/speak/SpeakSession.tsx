"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import LightbulbOutlined from "@mui/icons-material/LightbulbOutlined";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import TranslateRounded from "@mui/icons-material/TranslateRounded";
import ListenButton, { stopSpeaking } from "@/components/ListenButton";
import LiveDock from "@/components/live/LiveDock";
import { useLiveVoice, useReplyVoice, type LiveVoice } from "@/components/live/useLiveVoice";
import { ErrorRetry, LoadingBlock, Tag, Thinking } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { useStream } from "@/lib/stream";
import type { VoiceLang } from "@/lib/voice";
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
  const [error, setError] = useState<ApiError | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [ending, setEnding] = useState(false);
  const [showPhrases, setShowPhrases] = useState(false);
  const [lang, setLang] = useState<Lang>(supportLanguage === "te" ? "te" : "kn");
  const [auto, setAuto] = useState(false);
  const [consent, setConsent] = useState(audioConsent);
  const reply = useReplyVoice(READ_KEY);
  const sayAloud = reply.say;
  const lvRef = useRef<LiveVoice | null>(null);
  const sendRef = useRef<(raw: string, skip?: boolean, spoken?: VoiceLang) => Promise<void>>(async () => {});
  const stream = useStream<TurnReply>();
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(-1);

  useEffect(() => {
    const l = localStorage.getItem(LANG_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- saved preferences, read once
    if (l === "kn" || l === "te") setLang(l);
    setAuto(localStorage.getItem(AUTO_KEY) === "on");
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
        lvRef.current?.endLive();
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
      if (!r.retry && r.reply) void sayAloud(r.reply, !!lvRef.current?.liveRef.current);
    },
    [sid, stream, lang, sayAloud],
  );
  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const lv = useLiveVoice({
    reply,
    busy: stream.streaming || ending,
    consented: consent,
    onConsented: () => setConsent(true),
    // Live on a fresh scene: the partner speaks first.
    greeting: turns.length === 1 && turns[0].role === "assistant" ? turns[0].text : null,
    onFinal: (t, info) => void sendRef.current(t, false, info.language),
  });
  useEffect(() => {
    lvRef.current = lv;
  });
  useEffect(() => () => stopSpeaking(), []);

  async function finish() {
    if (!sid) return;
    lv.endLive();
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
    lv.endLive();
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
            <LiveDock
              lv={lv}
              reply={reply}
              text={text}
              setText={setText}
              onSubmit={() => void send(text)}
              busy={busy}
              sticky={false}
              label="Your answer"
              placeholder={pending ? "Say or type the sentence above" : "Say or type your answer in English"}
            />
          </Box>
        )
      )}

    </Stack>
  );
}
