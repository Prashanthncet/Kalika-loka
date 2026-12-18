"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import { currentStep, stepsDone, type MissionState } from "./types";

const STEP_TEXT = { warmup: "Say 5 short phrases", conversation: "Talk with Kalika", review: "Fix your mistakes" } as const;

/** Small white ring on the warm gradient: steps done out of 3. */
function Ring({ done, size }: { done: number; size: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Box role="img" aria-label={`${done} of 3 steps done`} sx={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke="rgba(255,255,255,.3)" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" stroke="#fff" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - done / 3) }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }} />
      </svg>
      <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
        {done >= 3 ? (
          <CheckRounded sx={{ fontSize: size * 0.45 }} />
        ) : (
          <Typography sx={{ fontWeight: 850, fontSize: size * 0.27, color: "inherit", letterSpacing: "-0.03em" }}>{done}/3</Typography>
        )}
      </Box>
    </Box>
  );
}

/**
 * "Today's mission" entry card for the home screens. Fetches /mission/today itself and renders nothing
 * while loading or if the request fails (so a missing backend simply hides it).
 */
export default function MissionCard({ compact = false }: { compact?: boolean }) {
  const reduce = useReducedMotion();
  const [m, setM] = useState<MissionState | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/v1/mission/today", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: MissionState | null) => {
        if (live && j && j.steps && Array.isArray(j.phrases)) setM(j);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (!m) return null;

  const done = stepsDone(m);
  const step = currentStep(m);
  const started = m.steps.warmup || m.steps.conversation || m.phrases.some((p) => p.done); // review alone may be auto-done
  const cta = m.completed ? "Done ✓" : started ? "Continue" : "Start";
  const line = m.completed ? "Great work. Come back tomorrow." : step ? `Next: ${STEP_TEXT[step]}` : "";

  return (
    <Box component={motion.div} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} whileHover={reduce ? undefined : { y: -3 }}>
      <ButtonBase
        component={Link}
        href="/mission"
        aria-label={`Today's mission: ${done} of 3 steps done. ${cta}`}
        sx={{
          width: "100%",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexWrap: { xs: "wrap", sm: "nowrap" },
          alignItems: "center",
          justifyContent: "flex-start",
          textAlign: "left",
          gap: { xs: 1.75, sm: 2.5 },
          p: compact ? 2 : { xs: 2, sm: 3 },
          borderRadius: compact ? "24px" : "28px",
          color: "#fff",
          background: m.completed ? "linear-gradient(135deg, #3f6b4b 0%, #4f7a5a 55%, #7fa66f 100%)" : "linear-gradient(135deg, #b45f2b 0%, #d9773a 55%, #e8a04f 100%)",
          boxShadow: "0 22px 44px -30px rgba(120,55,15,.9)",
          "& .MuiTouchRipple-root": { color: "#fff" },
        }}
      >
        <Box aria-hidden sx={{ position: "absolute", width: 220, height: 220, borderRadius: "50%", right: -70, top: -110, bgcolor: "rgba(255,255,255,.12)" }} />
        <Ring done={done} size={compact ? 60 : 72} />
        <Box sx={{ flex: 1, minWidth: 0, position: "relative" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 750, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.9 }}>Today&apos;s mission</Typography>
          <Typography component="h2" sx={{ fontSize: compact ? 19 : { xs: 19, sm: 24 }, fontWeight: 850, letterSpacing: "-0.02em", lineHeight: 1.2, mt: 0.25 }}>
            10 minutes of speaking
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 1.25, rowGap: 0.5, mt: 0.75 }}>
            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontWeight: 750, fontSize: 14 }}>
              <LocalFireDepartmentRounded sx={{ fontSize: 18, color: "#ffd166" }} />
              {m.streak}-day streak
            </Box>
            {line && <Typography sx={{ fontSize: 14, opacity: 0.92, minWidth: 0 }}>{line}</Typography>}
          </Box>
        </Box>
        <Box
          component="span"
          sx={{
            position: "relative",
            flexShrink: 0,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.5,
            width: { xs: "100%", sm: "auto" },
            minHeight: 48,
            px: 2.5,
            borderRadius: 999,
            bgcolor: "#fff",
            color: m.completed ? "#3f6b4b" : "#8a3b0f",
            fontWeight: 800,
            fontSize: 16,
          }}
        >
          {cta}
          {!m.completed && <ArrowForwardRounded sx={{ fontSize: 20 }} />}
        </Box>
      </ButtonBase>
    </Box>
  );
}
