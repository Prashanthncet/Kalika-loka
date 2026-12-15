"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import RecordVoiceOverRounded from "@mui/icons-material/RecordVoiceOverRounded";
import Celebration, { ConfettiBurst } from "@/components/mission/Celebration";
import Warmup from "@/components/mission/Warmup";
import { currentStep, NATIVE, STEP_ORDER, type MissionState, type StepKey } from "@/components/mission/types";
import ReviewDrill from "@/components/talk/ReviewDrill";
import { ErrorRetry, LoadingBlock } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Me = { audioConsent: boolean };
const STEP_LABEL: Record<StepKey, string> = { warmup: "Warm-up", conversation: "Talk", review: "Review" };
const STEP_TITLE: Record<StepKey, string> = { warmup: "Say after me", conversation: "Today's conversation", review: "Review mistakes" };
const CELEBRATED_KEY = "kl_mission_celebrated";

/** Three segments across the top: done ones full, the current one partly filled. */
function Progress({ m, step }: { m: MissionState; step: StepKey | null }) {
  const reduce = useReducedMotion();
  const phrasesDone = m.phrases.filter((p) => p.done).length;
  return (
    <Box component="ol" aria-label="Mission steps" sx={{ listStyle: "none", p: 0, m: 0, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: { xs: 0.75, sm: 1.25 } }}>
      {STEP_ORDER.map((k, i) => {
        const done = m.steps[k];
        const cur = k === step;
        const fill = done ? 100 : cur ? (k === "warmup" ? Math.max(6, (phrasesDone / Math.max(1, m.phrases.length)) * 100) : 6) : 0;
        return (
          <Box component="li" key={k} aria-current={cur ? "step" : undefined} sx={{ minWidth: 0 }}>
            <Box sx={{ height: 10, borderRadius: 10, bgcolor: "surfaceContainerHigh", overflow: "hidden" }}>
              <Box
                component={motion.div}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${fill}%` }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: i * 0.08 }}
                sx={{ height: "100%", borderRadius: 10, background: done ? "linear-gradient(90deg,#3f8a5a,#58a86f)" : "linear-gradient(90deg,#b45f2b,#e29358)" }}
              />
            </Box>
            <Stack direction="row" spacing={0.5} sx={{ mt: 0.75, alignItems: "center", minWidth: 0 }}>
              <Box
                component={motion.span}
                initial={false}
                animate={{ scale: done ? [1.3, 1] : 1 }}
                sx={{ width: 20, height: 20, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 800, bgcolor: done ? "#3f8a5a" : cur ? "primary.main" : "surfaceContainerHigh", color: done || cur ? "#fff" : "text.secondary" }}
              >
                {done ? <CheckRounded sx={{ fontSize: 14 }} /> : i + 1}
              </Box>
              <Typography noWrap sx={{ fontSize: { xs: 12.5, sm: 14 }, fontWeight: cur ? 800 : 650, color: done || cur ? "text.primary" : "text.secondary" }}>
                {STEP_LABEL[k]}
                <Box component="span" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                  {done ? " (done)" : cur ? " (now)" : ""}
                </Box>
              </Typography>
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
}

function StepTitle({ step, lang }: { step: StepKey; lang: MissionState["lang"] }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="overline" color="primary.main" sx={{ display: "block", lineHeight: 1.6 }}>
        Step {STEP_ORDER.indexOf(step) + 1} of 3
      </Typography>
      <Typography component="h2" sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 850, letterSpacing: "-0.03em", lineHeight: 1.15 }}>
        {STEP_TITLE[step]}
      </Typography>
      <Typography className={lang} lang={lang} sx={{ color: "text.secondary", mt: 0.25, fontSize: 16 }}>
        {NATIVE[lang][step]}
      </Typography>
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

function ConversationStep({ m }: { m: MissionState }) {
  return (
    <BigCard icon={<RecordVoiceOverRounded fontSize="inherit" />} title={m.conversation.label} text="Talk with Kalika in English for a few minutes. When you are done, tap “Finish & review”. This step ticks itself.">
      <Button component={Link} href={m.conversation.href} variant="contained" size="large" endIcon={<ArrowForwardRounded />} sx={bigButton}>
        Start talking
      </Button>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        Come back here after your chat.
      </Typography>
    </BigCard>
  );
}

function ReviewStep({ m, audioConsent, onMission, reload }: { m: MissionState; audioConsent: boolean; onMission: (m: MissionState) => void; reload: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function markDone() {
    setBusy(true);
    setError(null);
    try {
      onMission((await api<{ mission: MissionState }>("/mission/today/step", { method: "POST", json: { step: "review" } })).mission);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {m.review.due === 0 ? (
        <BigCard tone="green" icon="🎉" title="No mistakes to review today 🎉" text="Nothing is waiting for you. Nice!">
          {!m.steps.review && (
            <Button variant="contained" size="large" onClick={() => void markDone()} disabled={busy} sx={bigButton}>
              Continue
            </Button>
          )}
        </BigCard>
      ) : (
        <BigCard icon={<FactCheckOutlined fontSize="inherit" />} title={`${m.review.due} mistake${m.review.due === 1 ? "" : "s"} to fix`} text="Fix sentences you got wrong before. Say or type the correct sentence.">
          <Button variant="contained" size="large" onClick={() => setOpen(true)} disabled={busy} endIcon={<ArrowForwardRounded />} sx={bigButton}>
            Start review
          </Button>
        </BigCard>
      )}
      {error && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={error} onRetry={() => void markDone()} />
        </Box>
      )}
      <ReviewDrill
        open={open}
        audioConsent={audioConsent}
        onClose={(_changed, finished) => {
          setOpen(false);
          if (finished) void markDone();
          else reload();
        }}
      />
    </>
  );
}

export default function MissionPage() {
  const me = useApi<Me>("/me");
  const [m, setM] = useState<MissionState | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [fire, setFire] = useState(0);
  const [big, setBig] = useState(false);
  const seen = useRef<boolean | null>(null); // `completed` as last seen on this page
  const loading = useRef(false);

  /** Apply a new mission state; celebrate when it was finished just now (here, or in a Talk session). */
  const apply = useCallback((next: MissionState) => {
    const wasOpen = seen.current === false;
    seen.current = next.completed;
    setM(next);
    if (!next.completed) return;
    let fresh = false;
    try {
      fresh = localStorage.getItem(CELEBRATED_KEY) !== next.day;
      localStorage.setItem(CELEBRATED_KEY, next.day);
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
    // Back from a Talk session (another tab, or the app regaining focus): the conversation step may be done now.
    const onVisible = () => document.visibilityState === "visible" && void load();
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const step = m ? currentStep(m) : null;
  const done = m?.completed || (m && !step);

  return (
    <Box sx={{ maxWidth: 720, mx: "auto", pb: { xs: 4, md: 6 } }}>
      <title>Daily mission · Kalika Loka</title>
      <ConfettiBurst fire={fire} />

      <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", gap: 1.5, mt: { xs: 0.5, md: 1.5 }, mb: { xs: 2.5, md: 3 } }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main" sx={{ display: "block", lineHeight: 1.6 }}>
            Daily mission
          </Typography>
          <Typography component="h1" sx={{ fontSize: { xs: 28, sm: 38 }, fontWeight: 850, letterSpacing: "-0.035em", lineHeight: 1.1 }}>
            10 minutes of{" "}
            <Box component="em" className="serif" sx={{ fontWeight: 400, color: "primary.main" }}>
              speaking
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
          <Box sx={{ mb: { xs: 3, md: 4 } }}>
            <Progress m={m} step={done ? null : step} />
          </Box>
          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <Box key="done" component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Celebration mission={m} big={big} />
              </Box>
            ) : (
              step && (
                <Box key={step} component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
                  <StepTitle step={step} lang={m.lang} />
                  {step === "warmup" && <Warmup mission={m} audioConsent={!!me.data?.audioConsent} onMission={apply} />}
                  {step === "conversation" && <ConversationStep m={m} />}
                  {step === "review" && <ReviewStep m={m} audioConsent={!!me.data?.audioConsent} onMission={apply} reload={() => void load()} />}
                </Box>
              )
            )}
          </AnimatePresence>
        </>
      )}
    </Box>
  );
}
