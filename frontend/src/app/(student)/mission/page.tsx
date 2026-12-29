"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import Celebration, { ConfettiBurst } from "@/components/mission/Celebration";
import Journey, { KIND_ICON, STAGE_COLOR } from "@/components/mission/Journey";
import Warmup from "@/components/mission/Warmup";
import { currentTask, NATIVE, type MissionState, type MissionTaskState } from "@/components/mission/types";
import { ErrorRetry, LoadingBlock } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Me = { audioConsent: boolean };
const CELEBRATED_KEY = "kl_mission_celebrated";

/** Three segments across the top, one per stage: Easy, Intermediate, Advanced. */
function StageBar({ m }: { m: MissionState }) {
  const reduce = useReducedMotion();
  return (
    <Box component="ol" aria-label="Mission stages" sx={{ listStyle: "none", p: 0, m: 0, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: { xs: 0.75, sm: 1.25 } }}>
      {m.stages.map((s, i) => {
        const done = s.tasks.filter((t) => t.done).length;
        const fill = (done / Math.max(1, s.tasks.length)) * 100;
        return (
          <Box component="li" key={s.key} aria-current={s.current ? "step" : undefined} sx={{ minWidth: 0 }}>
            <Box sx={{ height: 10, borderRadius: 10, bgcolor: "surfaceContainerHigh", overflow: "hidden" }}>
              <Box component={motion.div} initial={reduce ? false : { width: 0 }} animate={{ width: `${s.done ? 100 : Math.max(fill, s.current ? 6 : 0)}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: i * 0.08 }} sx={{ height: "100%", borderRadius: 10, bgcolor: s.done ? "#3f8a5a" : STAGE_COLOR[s.key] }} />
            </Box>
            <Typography noWrap sx={{ mt: 0.75, fontSize: { xs: 12.5, sm: 14 }, fontWeight: s.current ? 800 : 650, color: s.done || s.current ? "text.primary" : "text.secondary" }}>
              {s.label}
              <Box component="span" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                {s.done ? " (done)" : s.current ? " (now)" : s.locked ? " (locked)" : ""}
              </Box>
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

/** Big friendly card used by the conversation and review steps. */
function BigCard({ icon, title, text, children, tone = "warm" }: { icon: React.ReactNode; title: React.ReactNode; text?: React.ReactNode; children?: React.ReactNode; tone?: "warm" | "green" }) {
  const reduce = useReducedMotion();
  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      sx={{ p: { xs: 2.5, sm: 4 }, borderRadius: "28px", bgcolor: "background.paper", border: 2, borderColor: tone === "green" ? "#3f8a5a" : "divider", boxShadow: "0 24px 50px -36px rgba(40,22,10,.55)", textAlign: "center" }}
    >
      <Box
        component={motion.div}
        animate={reduce ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        sx={{ width: 84, height: 84, mx: "auto", borderRadius: "28px", display: "grid", placeItems: "center", fontSize: 40, bgcolor: tone === "green" ? "rgba(63,138,90,.14)" : "primaryContainer.main", color: tone === "green" ? "#3f8a5a" : "primary.main" }}
      >
        {icon}
      </Box>
      <Typography component="h3" sx={{ mt: 2, fontSize: { xs: 22, sm: 26 }, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.2, overflowWrap: "anywhere" }}>
        {title}
      </Typography>
      {text && <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 16, maxWidth: 460, mx: "auto" }}>{text}</Typography>}
      {children && <Box sx={{ mt: 3 }}>{children}</Box>}
    </Box>
  );
}

const bigButton = { minHeight: 56, px: 4, borderRadius: 999, fontSize: 18, fontWeight: 800, textTransform: "none", width: { xs: "100%", sm: "auto" } } as const;

function CurrentTask({ t, stage }: { t: MissionTaskState; stage: string }) {
  const Icon = KIND_ICON[t.kind];
  return (
    <>
      <Box sx={{ mb: 2 }}>
        <Typography variant="overline" color="primary.main" sx={{ display: "block", lineHeight: 1.6 }}>
          {stage} · about {t.minutes} min
        </Typography>
        <Typography component="h2" sx={{ fontSize: { xs: 22, sm: 28 }, fontWeight: 850, letterSpacing: "-0.03em", lineHeight: 1.15, overflowWrap: "anywhere" }}>
          {t.title}
        </Typography>
      </Box>
      <BigCard icon={Icon ? <Icon fontSize="inherit" /> : "★"} title={t.hint || t.title} text={t.need > 1 ? `Do it ${t.need} times. Your progress ticks by itself: ${t.have} of ${t.need} so far.` : "When you finish, this ticks by itself."}>
        <Button component={Link} href={t.href} variant="contained" size="large" endIcon={<ArrowForwardRounded />} sx={bigButton}>
          {t.have > 0 ? "Continue" : "Start"}
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Come back here when you are done.
        </Typography>
      </BigCard>
    </>
  );
}

function SkipDialog({ m, open, busy, onClose, onSkip }: { m: MissionState; open: boolean; busy: boolean; onClose: () => void; onSkip: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="skip-title" fullWidth maxWidth="xs" sx={{ "& .MuiDialog-paper": { borderRadius: "24px", m: 2 } }}>
      <DialogTitle id="skip-title" sx={{ fontWeight: 800 }}>
        Skip Day {m.seq}?
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ color: "text.secondary" }}>
          You have done {m.done} of {m.total} tasks. If you skip, you get no mission XP for this day, and the next mission opens tomorrow. Your progress stays saved.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: "wrap" }}>
        <Button onClick={onClose} variant="contained" sx={{ minHeight: 44, borderRadius: 999, px: 3, textTransform: "none", fontWeight: 800, flex: { xs: "1 1 100%", sm: "0 0 auto" } }}>
          Keep going
        </Button>
        <Button onClick={onSkip} disabled={busy} color="inherit" sx={{ minHeight: 44, borderRadius: 999, px: 2.5, textTransform: "none", fontWeight: 700, flex: { xs: "1 1 100%", sm: "0 0 auto" } }}>
          {busy ? "Skipping…" : "Yes, skip this day"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function SkippedCard({ m }: { m: MissionState }) {
  return (
    <BigCard icon={<SkipNextRounded fontSize="inherit" />} title={`Day ${m.seq} skipped`} text={`No problem. You did ${m.done} of ${m.total} tasks. A new mission opens tomorrow. You can still practise anything you like today.`}>
      <Button component={Link} href="/dashboard" variant="contained" size="large" sx={bigButton}>
        Go to Home
      </Button>
    </BigCard>
  );
}

export default function MissionPage() {
  const me = useApi<Me>("/me");
  const [m, setM] = useState<MissionState | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [fire, setFire] = useState(0);
  const [big, setBig] = useState(false);
  const [askSkip, setAskSkip] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [skipErr, setSkipErr] = useState<ApiError | null>(null);
  const seen = useRef<boolean | null>(null); // `completed` as last seen on this page
  const loading = useRef(false);

  /** Apply a new mission state; celebrate when it was finished just now (here, or in another page). */
  const apply = useCallback((next: MissionState) => {
    const wasOpen = seen.current === false;
    seen.current = next.completed;
    setM(next);
    if (!next.completed) return;
    let fresh = false;
    const key = `${next.id}`;
    try {
      fresh = localStorage.getItem(CELEBRATED_KEY) !== key;
      localStorage.setItem(CELEBRATED_KEY, key);
    } catch {
      /* private mode */
    }
    if (next.completedNow || wasOpen || fresh) {
      setBig(true);
      setFire((f) => f + 1);
    }
  }, []);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      apply(await api<MissionState>("/mission/today"));
      setError(null);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      loading.current = false;
    }
  }, [apply]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    void load();
    // Back from another practice page (another tab, or the app regaining focus): a task may be done now.
    const onVisible = () => document.visibilityState === "visible" && void load();
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  async function skip() {
    setSkipping(true);
    setSkipErr(null);
    try {
      apply(await api<MissionState>("/mission/today/skip", { method: "POST", json: { confirm: true } }));
      setAskSkip(false);
    } catch (e) {
      setSkipErr(e as ApiError);
    } finally {
      setSkipping(false);
    }
  }

  const task = m ? currentTask(m) : null;
  const stage = m?.stages.find((s) => s.current);
  const finished = !!m && (m.completed || m.skipped);

  return (
    <Box sx={{ maxWidth: 720, mx: "auto", pb: { xs: 4, md: 6 } }}>
      <title>Daily mission · Akshara Loka</title>
      <ConfettiBurst fire={fire} />

      <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", gap: 1.5, mt: { xs: 0.5, md: 1.5 }, mb: { xs: 2.5, md: 3 } }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main" sx={{ display: "block", lineHeight: 1.6 }}>
            Daily mission{m ? ` · Day ${m.seq}` : ""}
          </Typography>
          <Typography component="h1" sx={{ fontSize: { xs: 28, sm: 38 }, fontWeight: 850, letterSpacing: "-0.035em", lineHeight: 1.1 }}>
            Easy to{" "}
            <Box component="em" className="serif" sx={{ fontWeight: 400, color: "primary.main" }}>
              advanced
            </Box>
          </Typography>
          {m && (
            <Typography className={m.lang} lang={m.lang} sx={{ mt: 0.75, color: "text.secondary", fontSize: { xs: 15, sm: 16 } }}>
              {NATIVE[m.lang].sub}
            </Typography>
          )}
        </Box>
        {m && (
          <Box
            component={motion.div}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.2 }}
            aria-label={`${m.streak}-day streak`}
            role="img"
            sx={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 0.25, pl: 1, pr: 1.5, height: 40, borderRadius: 999, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", fontWeight: 850, fontSize: 18 }}
          >
            <LocalFireDepartmentRounded sx={{ color: m.streak ? "#e8772e" : "text.disabled" }} />
            {m.streak}
          </Box>
        )}
      </Stack>

      {!m && !error && <LoadingBlock rows={3} />}
      {!m && error && <ErrorRetry error={error} onRetry={() => void load()} />}

      {m && (
        <>
          {m.carriedDays > 0 && !finished && (
            <Alert severity="info" sx={{ mb: 2.5, borderRadius: "16px" }}>
              This is Day {m.seq}, from {m.carriedDays} day{m.carriedDays === 1 ? "" : "s"} ago. The next mission opens when you finish it. You can also skip this day.
            </Alert>
          )}
          <Box sx={{ mb: { xs: 3, md: 4 } }}>
            <StageBar m={m} />
            <Typography sx={{ mt: 1.25, fontSize: 13.5, color: "text.secondary", fontWeight: 650 }}>
              {m.done} of {m.total} tasks done · about {m.minutes} minutes in all
            </Typography>
          </Box>
          <AnimatePresence mode="wait" initial={false}>
            {finished ? (
              <Box key="done" component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {m.completed ? <Celebration mission={m} big={big} /> : <SkippedCard m={m} />}
              </Box>
            ) : (
              task && (
                <Box key={task.key} component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
                  {task.kind === "warmup" ? (
                    <>
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="overline" color="primary.main" sx={{ display: "block", lineHeight: 1.6 }}>
                          Easy · warm-up
                        </Typography>
                        <Typography component="h2" sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 850, letterSpacing: "-0.03em", lineHeight: 1.15 }}>
                          Say after me
                        </Typography>
                        <Typography className={m.lang} lang={m.lang} sx={{ color: "text.secondary", mt: 0.25, fontSize: 16 }}>
                          {NATIVE[m.lang].warmup}
                        </Typography>
                      </Box>
                      <Warmup mission={m} audioConsent={!!me.data?.audioConsent} onMission={apply} />
                    </>
                  ) : (
                    <CurrentTask t={task} stage={stage?.label ?? ""} />
                  )}
                </Box>
              )
            )}
          </AnimatePresence>

          <Box sx={{ mt: { xs: 4, md: 5 } }}>
            <Typography component="h2" sx={{ fontSize: 20, fontWeight: 850, letterSpacing: "-0.02em", mb: 0.5 }}>
              Today&apos;s roadmap
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: 14.5, mb: 2 }}>
              Do the tasks in order. The next one unlocks when you finish the one before it.
            </Typography>
            <Journey stages={m.stages} />
          </Box>

          {!finished && (
            <Box sx={{ mt: 4, textAlign: "center" }}>
              <Button onClick={() => setAskSkip(true)} color="inherit" startIcon={<SkipNextRounded />} sx={{ minHeight: 44, borderRadius: 999, px: 2.5, textTransform: "none", fontWeight: 700, color: "text.secondary" }}>
                Skip this day
              </Button>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Stuck or busy? Skip it and the next mission opens tomorrow.
              </Typography>
            </Box>
          )}
          <SkipDialog m={m} open={askSkip} busy={skipping} onClose={() => setAskSkip(false)} onSkip={() => void skip()} />
          {skipErr && (
            <Box sx={{ mt: 2 }}>
              <ErrorRetry error={skipErr} onRetry={() => void skip()} />
            </Box>
          )}
        </>
      )}
    </Box>
  );
}
