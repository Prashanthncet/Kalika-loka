"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import AutoAwesomeOutlined from "@mui/icons-material/AutoAwesomeOutlined";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import ReplayRounded from "@mui/icons-material/ReplayRounded";
import TimerOutlined from "@mui/icons-material/TimerOutlined";
import { Confetti, CountUp } from "@/components/motion";
import { Celebrate } from "./Celebrate";
import { ErrorRetry, Eyebrow, Tag, Thinking } from "@/components/ui";
import { api, ApiError } from "@/lib/client";

export type GameId = "detective" | "order" | "pairs" | "gap" | "spell" | "sprint" | "polite";
export const SECONDS_PER_ITEM = 20;

/** Mirrors backend scoreRound so the live score matches what the server records. */
export function liveScore(results: boolean[]) {
  let combo = 0;
  let score = 0;
  for (const ok of results) {
    if (ok) {
      combo += 1;
      score += 100 + Math.min(combo - 1, 4) * 25;
    } else combo = 0;
  }
  return { score, combo };
}

/** Seconds since `running` became true; stops when it turns false. */
export function useStopwatch(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  const start = useRef<number | null>(null);
  useEffect(() => {
    if (!running) return;
    start.current = Date.now() - seconds * 1000;
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - (start.current ?? Date.now())) / 1000)), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resume from the current value only when `running` flips
  }, [running]);
  const reset = useCallback(() => setSeconds(0), []);
  return { seconds, reset };
}

export type ScoreResult = { score: number; correct: number; total: number; maxCombo: number; timeBonus: number; accuracy: number; best: number; newBest: boolean; xp: number };

/** Header strip for every game: back link, progress, live score, combo and the optional timer. */
export function GameBar({ title, index, total, results, timed, seconds, limit, ai, progressText }: { title: string; index: number; total: number; results: boolean[]; timed: boolean; seconds: number; limit: number; ai?: boolean; progressText?: string }) {
  const { score, combo } = liveScore(results);
  const left = Math.max(0, limit - seconds);
  return (
    <Stack spacing={1.5} sx={{ mb: { xs: 2.5, md: 3.5 } }}>
      <Celebrate fire={results.filter(Boolean).length} combo={combo} />
      <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
        <IconButton component={Link} href="/games" aria-label="Back to games" sx={{ ml: -1, display: { xs: "none", md: "inline-flex" } }}>
          <ArrowBackRounded />
        </IconButton>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Eyebrow sx={{ lineHeight: 1.4, display: { xs: "none", md: "block" } }}>Games</Eyebrow>
          <Typography component="h1" sx={{ fontWeight: 800, fontSize: { xs: 20, md: 24 }, letterSpacing: "-0.03em", lineHeight: 1.1 }} noWrap>
            {title}
          </Typography>
        </Box>
        <Stack direction="row" sx={{ alignItems: "center", gap: { xs: 1, sm: 1.5 } }}>
          {timed && (
            <Tag tone={left <= 10 ? "accent" : "line"} sx={{ fontVariantNumeric: "tabular-nums" }}>
              <TimerOutlined sx={{ fontSize: 15 }} />
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </Tag>
          )}
          <AnimatePresence>
            {combo >= 2 && (
              <motion.div key={combo} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
                <Tag tone="accent" sx={{ fontWeight: 800 }}>
                  <LocalFireDepartmentRounded sx={{ fontSize: 15 }} />×{combo}
                </Tag>
              </motion.div>
            )}
          </AnimatePresence>
          <Box sx={{ textAlign: "right", minWidth: 56 }} aria-live="polite">
            <Typography sx={{ fontWeight: 800, fontSize: 22, lineHeight: 1, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>
              <CountUp value={score} duration={0.4} />
            </Typography>
            <Typography variant="caption" color="text.secondary">
              score
            </Typography>
          </Box>
        </Stack>
      </Stack>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
        <LinearProgress variant="determinate" value={(index / Math.max(1, total)) * 100} sx={{ flex: 1 }} aria-label="Round progress" />
        <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums", minWidth: 36, textAlign: "right" }}>
          {progressText ?? `${Math.min(index + 1, total)}/${total}`}
        </Typography>
      </Stack>
      {ai && (
        <Typography variant="caption" color="text.secondary">
          AI-made round: the local model wrote these items and can get one wrong. The regular rounds are checked by hand.
        </Typography>
      )}
    </Stack>
  );
}

/** Start screen: how to play + optional timer. */
export function StartCard({ title, accent, how, timed, setTimed, onStart, loading, error, onRetry, note }: { title: string; accent: string; how: string[]; timed: boolean; setTimed: (v: boolean) => void; onStart: () => void; loading: boolean; error: ApiError | null; onRetry: () => void; note?: string }) {
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} sx={{ maxWidth: 620, mx: "auto", pt: { xs: 1, md: 4 } }}>
      <IconButton component={Link} href="/games" aria-label="Back to games" sx={{ ml: -1, mb: 1, display: { xs: "none", md: "inline-flex" } }}>
        <ArrowBackRounded />
      </IconButton>
      <Eyebrow>Round of 8</Eyebrow>
      <Typography variant="h2" component="h1" sx={{ mt: 1 }}>
        {title} <em>{accent}</em>
      </Typography>
      <Stack component="ol" spacing={1} sx={{ pl: 2.5, my: 3, color: "text.secondary" }}>
        {how.map((h) => (
          <Typography component="li" key={h}>
            {h}
          </Typography>
        ))}
      </Stack>
      {note && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {note}
        </Typography>
      )}
      <FormControlLabel control={<Switch checked={timed} onChange={(e) => setTimed(e.target.checked)} />} label={`Timer (${SECONDS_PER_ITEM} s per item, bonus for time left)`} sx={{ mb: 2.5 }} />
      {error && (
        <Box sx={{ mb: 2 }}>
          <ErrorRetry error={error} onRetry={onRetry} />
        </Box>
      )}
      <Box>
        <Button variant="contained" size="large" onClick={onStart} disabled={loading} sx={{ minWidth: 200, width: { xs: "100%", sm: "auto" } }}>
          {loading ? "Shuffling…" : "Start round"}
        </Button>
      </Box>
    </Box>
  );
}

/** "+8 XP" toast that floats up and fades (centred by a full-width wrapper: motion owns the transform). */
export function XpToast({ xp, show }: { xp: number; show: boolean }) {
  return (
    <Box sx={{ position: "fixed", left: 0, right: 0, bottom: { xs: 104, md: 36 }, display: "flex", justifyContent: "center", zIndex: 1500, pointerEvents: "none" }}>
      <AnimatePresence>
        {show && (
          <Box
            component={motion.div}
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            sx={{ px: 2.5, py: 1.25, borderRadius: 100, bgcolor: "espresso", color: "#f4eee4", fontWeight: 800, boxShadow: "0 20px 40px -20px rgba(0,0,0,.5)", whiteSpace: "nowrap" }}
          >
            +{xp} XP{" "}
            <Box component="span" className="serif" sx={{ fontWeight: 400, ml: 0.5, color: "#e29358" }}>
              well played
            </Box>
          </Box>
        )}
      </AnimatePresence>
    </Box>
  );
}

/** End-of-round card: score, best, combo, confetti, XP and what to do next. */
export function RoundEnd({ game, result, local, error, onAgain, onAi, aiBusy, aiError, extra }: { game: GameId; result: ScoreResult | null; local: { score: number; correct: number; total: number }; error: ApiError | null; onAgain: () => void; onAi?: () => void; aiBusy?: boolean; aiError?: ApiError | null; extra?: React.ReactNode }) {
  const [fire, setFire] = useState(0);
  const [toast, setToast] = useState(false);
  useEffect(() => {
    if (!result) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- celebrate once when the server confirms the score
    setFire((f) => f + 1);
    setToast(true);
    const t = setTimeout(() => setToast(false), 2600);
    return () => clearTimeout(t);
  }, [result]);
  const score = result?.score ?? local.score;
  const correct = result?.correct ?? local.correct;
  const total = result?.total ?? local.total;
  const praise = correct === total ? "Flawless." : correct / Math.max(1, total) >= 0.75 ? "Sharp work." : correct / Math.max(1, total) >= 0.5 ? "Good progress." : "Every round teaches.";
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} sx={{ maxWidth: 640, mx: "auto" }}>
      <Confetti fire={fire} />
      <XpToast xp={result?.xp ?? 0} show={toast && !!result} />
      <Box sx={{ bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", ".dark &": { bgcolor: "espresso", color: "#f4eee4" }, borderRadius: "24px", p: { xs: 3, md: 4.5 }, position: "relative", overflow: "hidden" }}>
        <Box aria-hidden sx={{ position: "absolute", right: -60, top: -60, width: 220, height: 220, borderRadius: "50%", bgcolor: "primary.main", opacity: 0.18 }} />
        <Typography variant="overline" sx={{ color: "primary.main" }}>
          Round complete
        </Typography>
        <Typography sx={{ fontSize: { xs: 34, md: 44 }, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.05, mt: 1 }}>
          {praise.split(" ").slice(0, -1).join(" ")} <span className="serif" style={{ fontWeight: 400, color: "var(--mui-palette-primary-main)" }}>{praise.split(" ").slice(-1)}</span>
        </Typography>
        <Stack direction="row" sx={{ mt: 3, gap: { xs: 3, md: 5 }, flexWrap: "wrap", position: "relative" }}>
          <Box>
            <Typography sx={{ fontSize: { xs: 44, md: 56 }, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>
              <CountUp value={score} />
            </Typography>
            <Typography className="serif" sx={{ fontSize: 17, opacity: 0.75 }}>
              points
            </Typography>
          </Box>
          <Box>
            <Typography sx={{ fontSize: { xs: 28, md: 34 }, fontWeight: 800, lineHeight: 1.3 }}>
              {correct}/{total}
            </Typography>
            <Typography className="serif" sx={{ fontSize: 17, opacity: 0.75 }}>
              {game === "pairs" ? "matches / tries" : "correct"}
            </Typography>
          </Box>
          {result && (
            <Box>
              <Typography sx={{ fontSize: { xs: 28, md: 34 }, fontWeight: 800, lineHeight: 1.3 }}>×{result.maxCombo}</Typography>
              <Typography className="serif" sx={{ fontSize: 17, opacity: 0.75 }}>
                best combo
              </Typography>
            </Box>
          )}
        </Stack>
        {result && (
          <Stack direction="row" sx={{ mt: 3, gap: 1, flexWrap: "wrap", alignItems: "center" }}>
            {result.newBest ? (
              <Box component={motion.span} initial={{ scale: 0.5 }} animate={{ scale: [0.5, 1.15, 1] }} transition={{ duration: 0.6, delay: 0.5 }} sx={{ display: "inline-flex", px: 1.5, py: 0.5, borderRadius: 100, bgcolor: "primary.main", color: "#fff", fontWeight: 800, fontSize: 13 }}>
                New best!
              </Box>
            ) : (
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Your best: {result.best}
              </Typography>
            )}
            {result.timeBonus > 0 && <Typography variant="body2" sx={{ opacity: 0.8 }}>· includes +{result.timeBonus} time bonus</Typography>}
          </Stack>
        )}
      </Box>
      {error && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={`Your score could not be saved: ${error.message}`} />
        </Box>
      )}
      {extra}
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ mt: 3, gap: 1.5 }}>
        <Button variant="contained" size="large" startIcon={<ReplayRounded />} onClick={onAgain}>
          Play again
        </Button>
        {onAi && (
          <Button variant="outlined" size="large" startIcon={<AutoAwesomeOutlined />} onClick={onAi} disabled={aiBusy}>
            More rounds (AI)
          </Button>
        )}
        <Button component={Link} href="/games" size="large">
          All games
        </Button>
      </Stack>
      {aiBusy && (
        <Box sx={{ mt: 2 }}>
          <Thinking label="Writing 5 new items for your level" note="The tutor runs on this computer, so this can take about half a minute." />
        </Box>
      )}
      {aiError && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={aiError} onRetry={onAi} />
        </Box>
      )}
    </Box>
  );
}

/** Posts the round to the server once; returns the confirmed score. */
export async function submitScore(game: GameId, body: { results: { id: string; correct: boolean; tap?: number; choice?: string; tiles?: string[] }[]; timed: boolean; seconds?: number }) {
  return api<ScoreResult>(`/games/${game}/score`, { method: "POST", json: body });
}

/** Shake animation for a wrong answer. */
export const shake = { x: [0, -8, 8, -6, 6, -3, 3, 0], transition: { duration: 0.45 } };

export type RoundRecord = { id: string; correct: boolean; tap?: number; choice?: string; tiles?: string[] };

/** Shared round state: start → play (8 items) → end (score saved once). */
export function useRound<T extends { id: string }>(game: GameId) {
  const [phase, setPhase] = useState<"start" | "play" | "end">("start");
  const [items, setItems] = useState<T[]>([]);
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<RoundRecord[]>([]);
  const [timed, setTimed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [ai, setAi] = useState(false);
  const [aiError, setAiError] = useState<ApiError | null>(null);
  const played = useRef<string[]>([]);
  const { seconds, reset: resetWatch } = useStopwatch(phase === "play" && timed);

  const begin = useCallback(
    (next: T[]) => {
      setItems(next);
      setIndex(0);
      setRecords([]);
      setResult(null);
      setSaveError(null);
      resetWatch();
      setPhase("play");
      played.current = [...played.current, ...next.map((x) => x.id)].slice(-40);
    },
    [resetWatch],
  );

  const start = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await api<{ items: T[] }>(`/games/${game}/round?exclude=${encodeURIComponent(played.current.join(","))}`);
      setAi(false);
      begin(r.items);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setLoading(false);
    }
  }, [game, begin]);

  const finish = useCallback(
    async (all: RoundRecord[], seconds: number) => {
      setPhase("end");
      try {
        setResult(await submitScore(game, { results: all, timed, seconds: timed ? seconds : undefined }));
      } catch (e) {
        setSaveError(e as ApiError);
      }
    },
    [game, timed],
  );

  /** Record an answer (once per item). */
  const record = useCallback((r: RoundRecord) => setRecords((rs) => [...rs, r]), []);

  /** Move on; ends the round after the last item. */
  const next = useCallback(
    (all = records) => {
      if (index + 1 >= items.length) void finish(all, seconds);
      else setIndex(index + 1);
    },
    [index, items.length, finish, records, seconds],
  );

  const moreAi = useCallback(async () => {
    setAiBusy(true);
    setAiError(null);
    try {
      const r = await api<{ items: T[] }>(`/games/${game}/ai`, { method: "POST", json: {} });
      setAi(true);
      begin(r.items);
    } catch (e) {
      setAiError(e as ApiError);
    } finally {
      setAiBusy(false);
    }
  }, [game, begin]);

  return { ai, phase, items, item: items[index] as T | undefined, index, records, record, next, finish, start, timed, setTimed, seconds, loading, error, result, saveError, moreAi, aiBusy, aiError };
}
