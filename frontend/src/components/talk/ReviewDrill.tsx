"use client";
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import CloseRounded from "@mui/icons-material/CloseRounded";
import MicRounded from "@mui/icons-material/MicRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import { AnimatePresence, motion } from "motion/react";
import { Confetti } from "@/components/motion";
import { ErrorRetry, Eyebrow, LoadingBlock, Tag, Title } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { useSpeechRecognition } from "@/lib/speech";
import { STEPS } from "./MistakeCard";

type DueItem = { id: string; category: string; original: string; explanation: string; example: string; stage: number; lapses: number };
type Result = { grade: { result: "correct" | "close" | "wrong"; passed: boolean; note: string }; expected: string; explanation: string; mistake: { stage: number; mastered: boolean; nextReviewAt: string } };

/** Review drill: fix each due sentence by typing or saying it; graded without the model, scheduled 1/3/7/14/30 days. */
/** `onClose(changed, finished)`: `finished` is true once every due item was answered (or nothing was due). */
export default function ReviewDrill({ open, onClose, category, audioConsent }: { open: boolean; onClose: (changed: boolean, finished: boolean) => void; category?: string; audioConsent: boolean }) {
  const phone = useMediaQuery("(max-width:600px)");
  const [items, setItems] = useState<DueItem[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const [score, setScore] = useState({ right: 0, mastered: 0 });
  const [fire, setFire] = useState(0);
  const sr = useSpeechRecognition({ lang: "en-IN", silenceMs: 1500, onFinal: (t) => setAnswer(t) });

  useEffect(() => {
    if (!open) return;
    let live = true;
    api<{ items: DueItem[] }>(`/mistakes/due?limit=10${category ? `&category=${encodeURIComponent(category)}` : ""}`)
      .then((d) => {
        if (!live) return;
        setItems(d.items);
        setI(0);
        setAnswer(d.items[0]?.original ?? "");
        setRes(null);
        setHint(false);
        setScore({ right: 0, mastered: 0 });
      })
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [open, category]);

  const cur = items?.[i];
  const done = items && i >= items.length;

  async function check() {
    if (!cur || busy) return;
    sr.abort();
    setBusy(true);
    try {
      const r = await api<Result>(`/mistakes/${cur.id}/review`, { method: "POST", json: { answer } });
      setRes(r);
      if (r.grade.passed) setScore((s) => ({ right: s.right + 1, mastered: s.mastered + (r.mistake.mastered ? 1 : 0) }));
      if (r.mistake.mastered) setFire((f) => f + 1);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }
  function next() {
    const n = i + 1;
    setI(n);
    setRes(null);
    setHint(false);
    setAnswer(items?.[n]?.original ?? "");
  }
  const close = () => {
    sr.abort();
    onClose(!!items && (i > 0 || !!res), !!items && (items.length === 0 || i >= items.length));
    setItems(null);
    setError(null);
  };

  const tone = res ? (res.grade.passed ? "sage.main" : "primary.main") : "divider";

  return (
    <Dialog open={open} onClose={close} fullScreen={phone} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: phone ? 0 : "28px", bgcolor: "background.default" } } }}>
      <Confetti fire={fire} />
      <Box sx={{ p: { xs: 2.5, sm: 3.5 }, minHeight: phone ? "100%" : 420, display: "flex", flexDirection: "column" }}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}>
          <Eyebrow>Review{items && items.length > 0 && !done ? ` · ${i + 1} of ${items.length}` : ""}</Eyebrow>
          <IconButton aria-label="Close review" onClick={close} sx={{ width: 44, height: 44 }}>
            <CloseRounded />
          </IconButton>
        </Stack>
        {items && items.length > 0 && <LinearProgress variant="determinate" value={(Math.min(i + (res ? 1 : 0), items.length) / items.length) * 100} sx={{ mb: 3, height: 4, borderRadius: 4 }} />}
        {error && <ErrorRetry error={error} />}
        {!items && !error && <LoadingBlock rows={2} />}
        {items && items.length === 0 && (
          <Box sx={{ textAlign: "center", py: 6 }}>
            <Title variant="h3" accent="all caught up">
              You are
            </Title>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Nothing is due right now. New mistakes come back for review the day after you make them.
            </Typography>
            <Button variant="contained" sx={{ mt: 3 }} onClick={close}>
              Back to the book
            </Button>
          </Box>
        )}

        <AnimatePresence mode="wait">
          {cur && (
            <Box key={cur.id} component={motion.div} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }} sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                <Tag tone="accent">{label(cur.category)}</Tag>
                <Tag>{STEPS[cur.stage] ?? 1}-day review</Tag>
              </Stack>
              <Typography color="text.secondary" variant="body2">
                Fix this:
              </Typography>
              <Typography className="serif" sx={{ fontSize: { xs: 26, sm: 30 }, lineHeight: 1.2, mb: 2, overflowWrap: "anywhere" }}>
                “{cur.original}”
              </Typography>
              {cur.explanation && (
                <Box sx={{ mb: 2 }}>
                  {hint ? (
                    <Typography variant="body2" color="text.secondary">
                      Hint: {cur.explanation}
                    </Typography>
                  ) : (
                    !res && (
                      <Button size="small" onClick={() => setHint(true)} sx={{ ml: -1 }}>
                        Show a hint
                      </Button>
                    )
                  )}
                </Box>
              )}
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                <TextField
                  fullWidth
                  multiline
                  maxRows={4}
                  label="Your corrected version"
                  value={sr.listening ? sr.interim || answer : answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={!!res}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (res) next();
                      else void check();
                    }
                  }}
                  slotProps={{ htmlInput: { maxLength: 500 } }}
                  sx={{ "& .MuiOutlinedInput-root": { bgcolor: "background.paper" }, "& fieldset": { borderColor: tone } }}
                />
                {sr.supported && audioConsent && !res && (
                  <IconButton aria-label={sr.listening ? "Stop" : "Say it"} onClick={() => (sr.listening ? sr.stop() : sr.start())} sx={{ width: 52, height: 52, bgcolor: sr.listening ? "ink" : "surfaceContainer", color: sr.listening ? "background.default" : "primary.main" }}>
                    {sr.listening ? <StopRounded /> : <MicRounded />}
                  </IconButton>
                )}
              </Stack>

              <AnimatePresence>
                {res && (
                  <Box component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} sx={{ mt: 2, p: 2, borderRadius: "18px", bgcolor: res.grade.passed ? "sage.soft" : "primaryContainer.main", color: res.grade.passed ? "sage.main" : "primaryContainer.contrastText" }}>
                    <Typography sx={{ fontWeight: 750, color: "inherit" }}>
                      {res.mistake.mastered ? "Mastered — this one is yours now." : res.grade.passed ? (res.grade.result === "close" ? "Nearly perfect" : "Correct") : "Not yet"}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "inherit", mt: 0.25 }}>
                      {res.grade.note}
                    </Typography>
                    <Typography sx={{ mt: 1, color: "text.primary", overflowWrap: "anywhere" }}>
                      <b>{res.expected}</b>
                    </Typography>
                    {res.explanation && (
                      <Typography className="serif" sx={{ color: "text.secondary", fontSize: 16 }}>
                        {res.explanation}
                      </Typography>
                    )}
                    <Typography variant="caption" sx={{ display: "block", mt: 1, color: "text.secondary" }}>
                      {res.mistake.mastered
                        ? "It will not come back for review."
                        : res.grade.passed
                          ? `Next review in ${STEPS[res.mistake.stage]} days.`
                          : "Back to the start: you will see it again tomorrow."}
                    </Typography>
                  </Box>
                )}
              </AnimatePresence>

              <Box sx={{ flex: 1 }} />
              <Box sx={{ mt: 3 }}>
                {res ? (
                  <Button variant="contained" size="large" fullWidth onClick={next} sx={{ minHeight: 52 }}>
                    {i + 1 < (items?.length ?? 0) ? "Next" : "See results"}
                  </Button>
                ) : (
                  <Button variant="contained" size="large" fullWidth onClick={check} disabled={busy || !answer.trim() || sr.listening} sx={{ minHeight: 52 }}>
                    Check
                  </Button>
                )}
              </Box>
            </Box>
          )}
          {done && items.length > 0 && (
            <Box key="done" component={motion.div} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} sx={{ textAlign: "center", py: 5 }}>
              <Eyebrow>Review finished</Eyebrow>
              <Typography sx={{ fontSize: 64, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1, mt: 1 }}>
                {score.right}/{items.length}
              </Typography>
              <Typography className="serif" sx={{ fontSize: 22, color: "text.secondary" }}>
                fixed correctly
              </Typography>
              {score.mastered > 0 && (
                <Typography sx={{ mt: 1.5, color: "sage.main", fontWeight: 650 }}>
                  {score.mastered} mistake{score.mastered > 1 ? "s" : ""} mastered for good.
                </Typography>
              )}
              <Typography color="text.secondary" sx={{ mt: 1.5 }}>
                Missed ones come back tomorrow. Correct ones wait longer each time: 1, 3, 7, 14, then 30 days.
              </Typography>
              <Button variant="contained" size="large" sx={{ mt: 3 }} onClick={close}>
                Done
              </Button>
            </Box>
          )}
        </AnimatePresence>
      </Box>
    </Dialog>
  );
}
