"use client";
import Link from "next/link";
import { use, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import LinearProgress from "@mui/material/LinearProgress";
import { AnimatePresence, motion } from "motion/react";
import { Confetti, Reveal } from "@/components/motion";
import ListenButton from "@/components/ListenButton";
import { ErrorRetry, LoadingBlock } from "@/components/ui";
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
    <Stack spacing={3} sx={{ maxWidth: 760 }}>
      <title>{`${lesson.title} · English Tutor`}</title>
      <Button component={Link} href="/learn" sx={{ alignSelf: "flex-start" }}>
        ← All lessons
      </Button>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1}>
          <Chip size="small" label={label(lesson.level)} />
          <Chip size="small" label={lesson.topic} />
        </Stack>
        <Typography variant="h2" component="h1">
          {lesson.title}
        </Typography>
      </Stack>

      {phase === "read" && (
        <Stack spacing={3}>
          <Card sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={2}>
              {lesson.explanation.split("\n\n").map((p, i) => (
                <Typography key={i} sx={{ fontSize: "1.0625rem", lineHeight: 1.7 }}>
                  {p}
                </Typography>
              ))}
            </Stack>
          </Card>
          {lesson.kannadaHint && (
            <Alert icon={false} severity="info" lang="kn" sx={{ fontSize: "1rem" }}>
              {lesson.kannadaHint}
            </Alert>
          )}
          <Stack spacing={1.5}>
            <Typography variant="h5" component="h2">
              Examples
            </Typography>
            {lesson.examples.map((e, i) => (
              <Card key={i} sx={{ p: 2, display: "flex", alignItems: "center", gap: 1.5, justifyContent: "space-between" }}>
                <Box>
                  <Typography sx={{ fontWeight: 600 }}>{e.en}</Typography>
                  {e.note && (
                    <Typography variant="body2" color="text.secondary">
                      {e.note}
                    </Typography>
                  )}
                </Box>
                <ListenButton text={e.en} compact label={`Listen: ${e.en}`} />
              </Card>
            ))}
          </Stack>
          <Button variant="contained" size="large" onClick={() => setPhase("quiz")} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
            Practise ({data.questions.length} questions)
          </Button>
        </Stack>
      )}

      <Confetti fire={burst} />
      {phase === "quiz" && !finished && q && (
        <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }}>
        <Card sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Typography variant="overline" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                Question {Math.min(seen.length + (result ? 0 : 1), data.questions.length)} of {data.questions.length}
              </Typography>
              <LinearProgress variant="determinate" value={(seen.length / data.questions.length) * 100} aria-label="Lesson progress" sx={{ flex: 1 }} />
              {combo >= 2 && (
                <motion.span key={combo} initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}>
                  <Chip size="small" color="warning" label={`🔥 ${combo} in a row`} />
                </motion.span>
              )}
            </Stack>
            <Typography variant="h4" component="h2">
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
        </Card>
        </motion.div>
        </AnimatePresence>
      )}

      {phase === "quiz" && finished && (
        <Reveal>
        <Card sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack spacing={2}>
            <Typography variant="h3" component="h2">
              Nice work!
            </Typography>
            <Typography>
              You answered {score.right} of {score.total} correctly this time.
            </Typography>
            <Typography color="text.secondary">
              {score.mastered ? "You have mastered this lesson." : "Mastery needs repeated correct answers, so practise it again on another day."}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button variant="contained" component={Link} href="/learn">
                More lessons
              </Button>
              <Button variant="tonal" onClick={() => { setSeen([]); setScore({ right: 0, total: 0, mastered: score.mastered }); setCurrent(null); setResult(null); setAnswer(""); reload(); }}>
                Practise again
              </Button>
            </Stack>
          </Stack>
        </Card>
        </Reveal>
      )}
    </Stack>
  );
}
