"use client";
import Link from "next/link";
import { use, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import LinearProgress from "@mui/material/LinearProgress";
import { AnimatePresence, motion } from "motion/react";
import { Confetti, Reveal } from "@/components/motion";
import ListenButton from "@/components/ListenButton";
import { ErrorRetry, Eyebrow, LoadingBlock, Panel, Tag } from "@/components/ui";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import LocalFireDepartmentOutlined from "@mui/icons-material/LocalFireDepartmentOutlined";
import { api, label, useApi } from "@/lib/client";

type Q = { id: string; type: "mcq" | "fill"; prompt: string; options: string[] };
type Detail = {
  lesson: { slug: string; title: string; level: string; topic: string; explanation: string; examples: { en: string; note: string }[]; kannadaHint: string; minutes: number };
  questions: Q[];
  progress: { answered: number; correct: number; mastered: boolean; recent: boolean[] };
};
type Result = { correct: boolean; correctAnswer: string; explanation: string; mastered: boolean; retryQuestionId: string | null };

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data, error, loading, reload } = useApi<Detail>(`/lessons/${slug}`);
  const [phase, setPhase] = useState<"read" | "quiz">("read");
  const [current, setCurrent] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, mastered: false });
  const [seen, setSeen] = useState<string[]>([]);
  const [combo, setCombo] = useState(0);
  const [burst, setBurst] = useState(0);

  const q = useMemo(() => data?.questions.find((x) => x.id === (current ?? data.questions[0]?.id)), [data, current]);
  // wrong answers can take mastery away again, so the latest answer wins over what was loaded before the quiz
  const won = score.total > 0 ? score.mastered : !!data?.progress.mastered;
  const finished = data && !q ? true : data && seen.length >= data.questions.length && !result && current === "__done";

  async function submit() {
    if (!q || !answer.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<Result>(`/lessons/${slug}/attempts`, { method: "POST", json: { questionId: q.id, answer } });
      setResult(r);
      setSeen((s) => [...new Set([...s, q.id])]);
      setScore((s) => ({ right: s.right + (r.correct ? 1 : 0), total: s.total + 1, mastered: r.mastered }));
      setCombo((c) => (r.correct ? c + 1 : 0));
      if (r.mastered && !data?.progress.mastered && !score.mastered) setBurst((b) => b + 1); // newly mastered: celebrate
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (!data) return;
    setAnswer("");
    if (result && !result.correct && result.retryQuestionId) {
      // wrong answer: a different, similar question in the same lesson
      setCurrent(result.retryQuestionId);
    } else {
      const remaining = data.questions.find((x) => !seen.includes(x.id) && x.id !== q?.id);
      setCurrent(remaining ? remaining.id : "__done");
    }
    setResult(null);
  }

  if (loading) return <LoadingBlock rows={3} />;
  if (error) return <ErrorRetry error={error} onRetry={reload} />;
  if (!data) return null;
  const { lesson } = data;

  return (
    <Stack spacing={3.5} sx={{ maxWidth: 780 }}>
      <title>{`${lesson.title} · Akshara Loka`}</title>
      <Button component={Link} href="/learn" startIcon={<ArrowBackRounded />} color="inherit" sx={{ alignSelf: "flex-start", ml: -1.5, color: "text.secondary" }}>
        All lessons
      </Button>
      <Box component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} sx={{ mt: "8px !important" }}>
        <Eyebrow>
          {label(lesson.level)} · {lesson.topic}
        </Eyebrow>
        <Typography variant="h1" component="h1" sx={{ mt: 1, fontSize: "clamp(2.3rem, 1.6rem + 2.6vw, 3.6rem)" }}>
          {lesson.title}
        </Typography>
        <Typography className="serif" sx={{ mt: 1, fontSize: { xs: 19, md: 22 }, color: "text.secondary" }}>
          About {lesson.minutes} minutes · {data.questions.length} practice questions
        </Typography>
      </Box>

      {phase === "read" && (
        <Stack spacing={3}>
          <Panel pad={4}>
            <Eyebrow color="text.secondary">The idea</Eyebrow>
            <Stack spacing={2} sx={{ mt: 1.5 }}>
              {lesson.explanation.split("\n\n").map((p, i) => (
                <Typography key={i} sx={i === 0 ? { fontSize: { xs: 19, md: 21 }, lineHeight: 1.5, fontWeight: 550, letterSpacing: "-0.015em" } : { fontSize: "1.0625rem", lineHeight: 1.7 }}>
                  {p}
                </Typography>
              ))}
            </Stack>
          </Panel>
          {lesson.kannadaHint && (
            <Panel pad={2.5} sx={{ bgcolor: "sage.soft", borderColor: "transparent" }}>
              <Eyebrow color="sage.main">ಕನ್ನಡದಲ್ಲಿ · in Kannada</Eyebrow>
              <Typography lang="kn" className="kn" sx={{ mt: 0.75, fontSize: "1.02rem", lineHeight: 1.75 }}>
                {lesson.kannadaHint}
              </Typography>
            </Panel>
          )}
          <Box>
            <Eyebrow>Examples</Eyebrow>
            <Box sx={{ mt: 1.25, borderTop: 1, borderColor: "text.primary" }}>
              {lesson.examples.map((e, i) => (
                <Stack key={i} direction="row" spacing={2} sx={{ alignItems: "center", py: 1.5, borderBottom: 1, borderColor: "divider" }}>
                  <Typography className="serif" sx={{ fontSize: 22, color: "primary.main", width: 22, flexShrink: 0 }}>
                    {i + 1}
                  </Typography>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 650, fontSize: 16.5, letterSpacing: "-0.01em" }}>{e.en}</Typography>
                    {e.note && (
                      <Typography variant="body2" color="text.secondary">
                        {e.note}
                      </Typography>
                    )}
                  </Box>
                  <ListenButton text={e.en} compact label={`Listen: ${e.en}`} />
                </Stack>
              ))}
            </Box>
          </Box>
          <Button variant="contained" size="large" onClick={() => setPhase("quiz")} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
            Practise ({data.questions.length} questions)
          </Button>
        </Stack>
      )}

      <Confetti fire={burst} />
      {phase === "quiz" && !finished && q && (
        <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }}>
        <Panel pad={4}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Typography variant="overline" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                Question {Math.min(seen.length + (result ? 0 : 1), data.questions.length)} of {data.questions.length}
              </Typography>
              <LinearProgress variant="determinate" value={(seen.length / data.questions.length) * 100} aria-label="Lesson progress" sx={{ flex: 1 }} />
              {combo >= 2 && (
                <motion.span key={combo} initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}>
                  <Tag tone="accent">
                    <LocalFireDepartmentOutlined sx={{ fontSize: 15 }} /> {combo} in a row
                  </Tag>
                </motion.span>
              )}
            </Stack>
            <Typography variant="h3" component="h2">
              {q.prompt}
            </Typography>
            {q.type === "mcq" ? (
              <ToggleButtonGroup
                exclusive
                orientation="vertical"
                fullWidth
                value={answer || null}
                disabled={!!result}
                onChange={(_, v) => v && setAnswer(v)}
                aria-label="Choose an answer"
              >
                {q.options.map((o) => (
                  <ToggleButton key={o} value={o} sx={{ justifyContent: "flex-start", py: 1.5, px: 2.5, mb: 1, border: 1, borderColor: "divider", borderRadius: "16px !important" }}>
                    {o}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            ) : (
              <TextField label="Your answer" value={answer} disabled={!!result} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !result && submit()} autoComplete="off" />
            )}
            {err && <ErrorRetry error={err} onRetry={submit} />}
            {result && (
              <motion.div initial={{ opacity: 0, scale: 0.94, x: 0 }} animate={result.correct ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, x: [0, -8, 8, -6, 6, 0] }} transition={{ duration: 0.4 }}>
              <Alert severity={result.correct ? "success" : "warning"} role="status">
                <Typography sx={{ fontWeight: 600 }}>{result.correct ? "Correct!" : `Not quite. Answer: ${result.correctAnswer}`}</Typography>
                <Typography variant="body2">{result.explanation}</Typography>
                {!result.correct && <Typography variant="body2" sx={{ mt: 1 }}>Let&apos;s try a similar one.</Typography>}
              </Alert>
              </motion.div>
            )}
            {!result ? (
              <Button variant="contained" size="large" onClick={submit} disabled={busy || !answer.trim()}>
                Check answer
              </Button>
            ) : (
              <Button variant="contained" size="large" onClick={next}>
                Continue
              </Button>
            )}
          </Stack>
        </Panel>
        </motion.div>
        </AnimatePresence>
      )}

      {phase === "quiz" && finished && (
        <Reveal>
        <Panel tone="espresso" pad={4}>
          <Stack spacing={2}>
            <Eyebrow color="#e29358 !important">Lesson complete</Eyebrow>
            <Typography component="h2" sx={{ fontSize: { xs: 36, md: 48 }, fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1 }}>
              {won ? "Conquered!" : "Nice work!"}
            </Typography>
            <Typography className="serif" sx={{ fontSize: { xs: 21, md: 24 } }}>
              You answered {score.right} of {score.total} correctly this time.
            </Typography>
            <Typography sx={{ color: "#cdbdaa !important" }}>
              {won ? "You have mastered this topic. The next step on your path is open." : "You are getting closer. Practise again to conquer it and open the next step."}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ "& .MuiButton-root": { minHeight: 44 } }}>
              <Button variant="contained" component={Link} href="/path">
                {won ? "See my next step" : "Back to my path"}
              </Button>
              <Button component={Link} href="/learn" sx={{ color: "#f4eee4" }}>
                More lessons
              </Button>
              <Button variant="outlined" sx={{ color: "#f4eee4", borderColor: "rgba(244,238,228,.3)", "&:hover": { borderColor: "#f4eee4" } }} onClick={() => { setSeen([]); setScore({ right: 0, total: 0, mastered: score.mastered }); setCurrent(null); setResult(null); setAnswer(""); reload(); }}>
                Practise again
              </Button>
            </Stack>
          </Stack>
        </Panel>
        </Reveal>
      )}
    </Stack>
  );
}
