"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import HeadphonesOutlined from "@mui/icons-material/HeadphonesOutlined";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import { Confetti } from "@/components/motion";
import { speak } from "@/components/ListenButton";
import { ErrorRetry, Eyebrow, LoadingBlock, Panel, Tag, Title } from "@/components/ui";
import { SkillBars } from "@/components/path/CefrCard";
import { CEFR_INFO, SKILL_LABEL, type Overview, type PlacementResult, type ReviewRow, type Skill } from "@/components/path/cefr";
import { api, useApi } from "@/lib/client";

type Item = { id: string; skill: Skill; prompt: string; passage: string | null; audio: string | null; options: string[] };
type Step = { done: false; item: Item; index: number; max: number } | { done: true; result: PlacementResult; review: ReviewRow[] };

const SKILL_ICON_TEXT: Record<Skill, string> = { grammar: "Grammar", vocabulary: "Vocabulary", reading: "Reading", listening: "Listening" };

export default function Page() {
  const { data: ov, loading } = useApi<Overview>("/path");
  const [testId, setTestId] = useState<string | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ testId: string; item: Item; index: number; max: number }>("/path/placement", { method: "POST" });
      setTestId(r.testId);
      setStep({ done: false, item: r.item, index: r.index, max: r.max });
      setChoice(null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function resume(id: string) {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ done: boolean; item?: Item; index?: number; max?: number; result?: PlacementResult; review?: ReviewRow[] }>(`/path/placement/${id}`);
      setTestId(id);
      setStep(r.done ? { done: true, result: r.result!, review: r.review ?? [] } : { done: false, item: r.item!, index: r.index!, max: r.max! });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const answer = useCallback(
    async (c: number) => {
      if (!testId || !step || step.done || busy) return;
      setBusy(true);
      setErr(null);
      try {
        const r = await api<{ done: boolean; item?: Item; index?: number; max?: number; result?: PlacementResult; review?: ReviewRow[] }>(`/path/placement/${testId}/answer`, { method: "POST", json: { itemId: step.item.id, choice: c } });
        if (typeof window !== "undefined") window.speechSynthesis?.cancel();
        if (r.done) {
          setStep({ done: true, result: r.result!, review: r.review ?? [] });
          setBurst((b) => b + 1);
        } else setStep({ done: false, item: r.item!, index: r.index!, max: r.max! });
        setChoice(null);
      } catch (e) {
        const msg = (e as Error).message;
        setErr(msg);
        if (/already answered/i.test(msg)) void resume(testId);
      } finally {
        setBusy(false);
      }
    },
    [testId, step, busy],
  );

  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <title>Level test · Akshara Loka</title>
      <Confetti fire={burst} />
      <Button component={Link} href="/path" startIcon={<ArrowBackRounded />} sx={{ ml: -1, mb: 1 }}>
        My path
      </Button>
      {err && (
        <Box sx={{ mb: 2 }}>
          <ErrorRetry error={err} />
        </Box>
      )}
      {!step && (loading ? <LoadingBlock rows={2} /> : <Intro busy={busy} onStart={start} active={ov?.activeTest ?? null} onResume={resume} />)}
      {step && !step.done && <Question key={step.item.id} step={step} choice={choice} setChoice={setChoice} busy={busy} onAnswer={answer} />}
      {step && step.done && <Result result={step.result} review={step.review} kannada={ov?.user.supportLanguage === "kn"} profileLevel={ov?.user.level ?? "beginner"} />}
    </Box>
  );
}

function Intro({ busy, onStart, active, onResume }: { busy: boolean; onStart: () => void; active: Overview["activeTest"]; onResume: (id: string) => void }) {
  const points = [
    ["16–20 questions", "They adapt: two right moves you up a level, two wrong moves you down."],
    ["Four skills", "Grammar, vocabulary, short reading and listening (turn your sound on)."],
    ["About 12 minutes", "No timer and no AI. If you don't know, say so; guessing makes the result less useful."],
  ];
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <Eyebrow>Level test</Eyebrow>
      <Title variant="h2" component="h1" accent="English level" sx={{ mt: 1 }}>
        Find your
      </Title>
      <Typography color="text.secondary" sx={{ mt: 1.5, fontSize: 16, maxWidth: 560 }}>
        A short adaptive test set in college life: hostel, canteen, placement drives, bus stands. The result is an estimate on the CEFR scale (A1 to C1).
      </Typography>
      <Stack spacing={0} sx={{ mt: 3.5, borderTop: "1px solid", borderColor: "divider" }}>
        {points.map(([t, d], i) => (
          <Stack key={t} direction="row" spacing={2.5} sx={{ py: 2, borderBottom: "1px solid", borderColor: "divider" }} component={motion.div} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
            <Typography className="serif" sx={{ fontSize: 28, lineHeight: 1, color: "primary.main", width: 28, flexShrink: 0 }}>
              {i + 1}
            </Typography>
            <Box>
              <Typography sx={{ fontWeight: 750, fontSize: 16 }}>{t}</Typography>
              <Typography sx={{ color: "text.secondary", fontSize: 14.5, mt: 0.25 }}>{d}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 3.5 }}>
        {active && (
          <Button variant="contained" size="large" onClick={() => onResume(active.id)} disabled={busy} sx={{ minHeight: 52 }}>
            Continue ({active.answered} answered)
          </Button>
        )}
        <Button variant={active ? "outlined" : "contained"} size="large" onClick={onStart} disabled={busy} endIcon={<ArrowForwardRounded />} sx={{ minHeight: 52 }}>
          {active ? "Start again" : "Start the test"}
        </Button>
      </Stack>
    </motion.div>
  );
}

function Question({ step, choice, setChoice, busy, onAnswer }: { step: Extract<Step, { done: false }>; choice: number | null; setChoice: (n: number) => void; busy: boolean; onAnswer: (c: number) => void }) {
  const { item } = step;
  const [plays, setPlays] = useState(0);
  const playing = useRef(false);
  const play = async () => {
    if (!item.audio || playing.current) return;
    playing.current = true;
    setPlays((p) => p + 1);
    try {
      await speak(item.audio, "en");
    } finally {
      playing.current = false;
    }
  };
  // keyboard: 1–4 choose, Enter confirms
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= item.options.length) setChoice(n - 1);
      if (e.key === "Enter" && choice !== null) onAnswer(choice);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, choice, setChoice, onAnswer]);
  const pct = Math.min(100, ((step.index - 1) / step.max) * 100);

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "text.secondary" }}>
          Question {step.index}
          <Box component="span" sx={{ color: "text.disabled", fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>
            {" "}
            · about 16–20
          </Box>
        </Typography>
        <Tag tone="accent">{SKILL_ICON_TEXT[item.skill]}</Tag>
      </Stack>
      <Box sx={{ height: 3, bgcolor: "divider", borderRadius: 3, overflow: "hidden", mb: { xs: 3, md: 4 } }} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Test progress">
        <Box component={motion.div} initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }} sx={{ height: "100%", bgcolor: "primary.main" }} />
      </Box>

      <AnimatePresence mode="wait">
        <motion.div key={item.id} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
          {item.passage && (
            <Panel tone="sand" pad={2.5} sx={{ mb: 2.5 }}>
              <Typography sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "text.disabled", mb: 1 }}>Read</Typography>
              <Typography sx={{ fontSize: { xs: 16, md: 17 }, lineHeight: 1.65 }}>{item.passage}</Typography>
            </Panel>
          )}
          {item.audio && (
            <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 2.5 }}>
              <ButtonBase
                onClick={play}
                aria-label={plays ? "Play again" : "Play the audio"}
                sx={{ width: 72, height: 72, borderRadius: "50%", bgcolor: "espresso", color: "#f4eee4", flexShrink: 0, boxShadow: "0 16px 30px -18px rgba(36,22,15,.9)", "&:hover": { transform: "scale(1.04)" }, transition: "transform 160ms" }}
              >
                <Box component={motion.span} animate={plays === 0 ? { scale: [1, 1.12, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.6 }} sx={{ display: "inline-flex" }}>
                  <VolumeUpRounded sx={{ fontSize: 32 }} />
                </Box>
              </ButtonBase>
              <Box>
                <Typography sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 0.75 }}>
                  <HeadphonesOutlined fontSize="small" /> {plays ? "Play again if you need to" : "Listen first"}
                </Typography>
                <Typography sx={{ fontSize: 13.5, color: "text.secondary" }}>The sentence is spoken aloud; it is not shown.</Typography>
              </Box>
            </Stack>
          )}
          <Typography component="h1" sx={{ fontWeight: 780, fontSize: { xs: 22, md: 28 }, letterSpacing: "-0.025em", lineHeight: 1.25, mb: 2.5, overflowWrap: "anywhere" }}>
            {item.prompt}
          </Typography>
          <Stack spacing={1.25} role="radiogroup" aria-label="Answer options">
            {item.options.map((o, i) => {
              const on = choice === i;
              return (
                <ButtonBase
                  key={o}
                  role="radio"
                  aria-checked={on}
                  onClick={() => setChoice(i)}
                  disabled={busy}
                  sx={{
                    justifyContent: "flex-start",
                    textAlign: "left",
                    gap: 1.75,
                    minHeight: 56,
                    px: 2,
                    py: 1.25,
                    borderRadius: "16px",
                    border: "1.5px solid",
                    borderColor: on ? "primary.main" : "divider",
                    bgcolor: on ? "primaryContainer.main" : "surfaceContainerLow",
                    color: on ? "primaryContainer.contrastText" : "text.primary",
                    transition: "border-color 160ms, background-color 160ms, transform 120ms",
                    "&:hover": { borderColor: "primary.main" },
                    "&:active": { transform: "scale(0.99)" },
                  }}
                >
                  <Box sx={{ width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0, fontSize: 13, fontWeight: 800, border: "1.5px solid", borderColor: on ? "primary.main" : "divider", bgcolor: on ? "primary.main" : "transparent", color: on ? "primary.contrastText" : "text.secondary" }}>
                    {String.fromCharCode(65 + i)}
                  </Box>
                  <Typography sx={{ fontSize: 16, fontWeight: on ? 700 : 500, overflowWrap: "anywhere" }}>{o}</Typography>
                </ButtonBase>
              );
            })}
          </Stack>
        </motion.div>
      </AnimatePresence>

      <Stack direction="row" spacing={1} sx={{ mt: 3, justifyContent: "space-between", alignItems: "center" }}>
        <Button onClick={() => onAnswer(-1)} disabled={busy} sx={{ color: "text.secondary" }}>
          I don&apos;t know
        </Button>
        <Button variant="contained" size="large" endIcon={<ArrowForwardRounded />} disabled={choice === null || busy} onClick={() => choice !== null && onAnswer(choice)} sx={{ minHeight: 52, px: 3.5 }}>
          {busy ? "Checking…" : "Next"}
        </Button>
      </Stack>
    </Box>
  );
}

function Result({ result, review, kannada, profileLevel }: { result: PlacementResult; review: ReviewRow[]; kannada: boolean; profileLevel: string }) {
  const info = CEFR_INFO[result.cefr];
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(profileLevel);
  const [saving, setSaving] = useState(false);
  async function apply() {
    setSaving(true);
    try {
      const r = await api<{ level: string }>("/path/level", { method: "POST", json: { cefr: result.cefr } });
      setLevel(r.level);
    } finally {
      setSaving(false);
    }
  }
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <Eyebrow>Your result · an estimate</Eyebrow>
      <Stack direction="row" spacing={{ xs: 2, md: 3 }} sx={{ alignItems: "flex-end", mt: 1 }}>
        <Typography component={motion.p} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.1 }} className="serif" sx={{ fontSize: { xs: 120, md: 160 }, lineHeight: 0.8, color: "primary.main", letterSpacing: "-0.04em" }}>
          {result.cefr}
        </Typography>
        <Box sx={{ pb: { xs: 0.5, md: 1.5 }, minWidth: 0 }}>
          <Typography variant="h3" component="h1">
            {info.name}
          </Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 14, mt: 0.5 }}>
            {result.correct} of {result.answered} right · {result.confidence} confidence
          </Typography>
        </Box>
      </Stack>

      <Panel pad={3} sx={{ mt: 3.5 }}>
        <Typography sx={{ fontWeight: 750, fontSize: 16 }}>What this means</Typography>
        <Typography sx={{ mt: 0.75, fontSize: 15.5, lineHeight: 1.65 }}>{info.means}</Typography>
        <Typography sx={{ mt: 1.25, fontSize: 15, color: "text.secondary", lineHeight: 1.6 }}>
          <b>Next:</b> {info.next}
        </Typography>
        {kannada && (
          <Typography className="kn" lang="kn" sx={{ mt: 1.5, fontSize: 15.5, color: "text.secondary" }}>
            {info.kn}
          </Typography>
        )}
        <Box sx={{ mt: 3 }}>
          <SkillBars result={result} />
        </Box>
        <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 1.5 }}>
          Skill levels come from only 3–6 questions each, so treat them as a rough guide. A short test cannot measure speaking or writing.
        </Typography>
      </Panel>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 3 }}>
        <Button component={Link} href="/path" variant="contained" size="large" endIcon={<ArrowForwardRounded />} sx={{ minHeight: 52 }}>
          Build my study plan
        </Button>
        {level !== info.profile ? (
          <Button variant="outlined" size="large" onClick={apply} disabled={saving} sx={{ minHeight: 52 }}>
            Set my profile level to {info.profile}
          </Button>
        ) : (
          <Alert severity="success" icon={<CheckRounded />} sx={{ alignItems: "center", py: 0 }}>
            Profile level: {level}
          </Alert>
        )}
      </Stack>

      {review.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Button onClick={() => setOpen((o) => !o)} sx={{ ml: -1 }}>
            {open ? "Hide" : "Review"} your answers ({review.filter((r) => !r.correct).length} to learn from)
          </Button>
          <Collapse in={open}>
            <Stack sx={{ mt: 1, borderTop: "1px solid", borderColor: "divider" }}>
              {review.map((r) => (
                <Stack key={r.id} direction="row" spacing={1.5} sx={{ py: 1.75, borderBottom: "1px solid", borderColor: "divider" }}>
                  <Box sx={{ width: 26, height: 26, borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0, bgcolor: r.correct ? "sage.soft" : "primaryContainer.main", color: r.correct ? "sage.main" : "primary.main", mt: 0.25 }}>
                    {r.correct ? <CheckRounded sx={{ fontSize: 16 }} /> : <CloseRounded sx={{ fontSize: 16 }} />}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 12, color: "text.disabled", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                      {r.level} · {SKILL_LABEL[r.skill]}
                    </Typography>
                    <Typography sx={{ fontWeight: 650, fontSize: 15, overflowWrap: "anywhere" }}>{r.prompt}</Typography>
                    <Typography sx={{ fontSize: 14, color: "text.secondary", mt: 0.25 }}>
                      {r.correct ? (
                        <>Your answer: {r.answer}</>
                      ) : (
                        <>
                          You chose “{r.chose}”. Answer: <b>{r.answer}</b>
                        </>
                      )}
                    </Typography>
                    <Typography sx={{ fontSize: 13.5, color: "text.secondary", fontStyle: "italic" }}>{r.why}</Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          </Collapse>
        </Box>
      )}
    </motion.div>
  );
}
