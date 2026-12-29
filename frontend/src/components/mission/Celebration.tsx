"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import { CountUp } from "@/components/motion";
import type { MissionState } from "./types";

const COLORS = ["#b45f2b", "#e29358", "#f2c14e", "#4f7a5a", "#4285f4", "#d96570", "#9b72cb"];
type Bit = { id: number; x: number; y: number; fall: number; r: number; c: string; w: number; h: number; d: number; round: boolean };

/** Full-screen confetti burst built on motion/react. Bump `fire` to burst again. Nothing for reduced motion. */
export function ConfettiBurst({ fire }: { fire: number }) {
  const reduce = useReducedMotion();
  const [bits, setBits] = useState<Bit[]>([]);
  useEffect(() => {
    if (!fire || reduce) return;
    const n = 90;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new burst for each `fire`
    setBits(
      Array.from({ length: n }, (_, i) => {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const v = 140 + Math.random() * 260;
        return { id: fire * 1000 + i, x: Math.cos(a) * v, y: Math.sin(a) * v - 120, fall: 380 + Math.random() * 260, r: Math.random() * 720 - 360, c: COLORS[i % COLORS.length], w: 6 + Math.random() * 7, h: 5 + Math.random() * 8, d: Math.random() * 0.15, round: i % 4 === 0 };
      }),
    );
    const t = setTimeout(() => setBits([]), 2600);
    return () => clearTimeout(t);
  }, [fire, reduce]);
  if (!bits.length) return null;
  return (
    <Box aria-hidden sx={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 2000 }}>
      <Box sx={{ position: "absolute", left: "50%", top: "38%", width: 0, height: 0 }}>
        {bits.map((b) => (
          <motion.span
            key={b.id}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
            animate={{ x: [0, b.x, b.x * 1.15], y: [0, b.y, b.y + b.fall], opacity: [1, 1, 0], rotate: b.r, scale: 1 }}
            transition={{ duration: 2.2, delay: b.d, ease: "easeOut", times: [0, 0.3, 1] }}
            style={{ position: "absolute", width: b.w, height: b.round ? b.w : b.h, background: b.c, borderRadius: b.round ? "50%" : 2 }}
          />
        ))}
      </Box>
    </Box>
  );
}

/** The finish line: streak flame, XP, level and a nudge to come back tomorrow. `big` = it was finished just now. */
export default function Celebration({ mission, big }: { mission: MissionState; big: boolean }) {
  const reduce = useReducedMotion();
  const pop = (delay: number) => (reduce ? {} : { initial: { opacity: 0, scale: 0.6, y: 12 }, animate: { opacity: 1, scale: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 380, damping: 18, delay } });
  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      sx={{
        position: "relative",
        overflow: "hidden",
        textAlign: "center",
        px: { xs: 2, sm: 4 },
        py: { xs: 4, sm: 6 },
        borderRadius: "32px",
        color: "#fff",
        background: "linear-gradient(160deg, #b45f2b 0%, #d9773a 45%, #e8a04f 100%)",
        boxShadow: "0 30px 60px -36px rgba(120,55,15,.8)",
      }}
    >
      <Box aria-hidden sx={{ position: "absolute", width: 320, height: 320, borderRadius: "50%", top: -160, right: -120, bgcolor: "rgba(255,255,255,.12)" }} />
      <Box aria-hidden sx={{ position: "absolute", width: 220, height: 220, borderRadius: "50%", bottom: -120, left: -80, bgcolor: "rgba(255,255,255,.08)" }} />

      <Typography sx={{ position: "relative", fontSize: 13, fontWeight: 750, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.9 }}>{big ? "Mission complete" : `Day ${mission.seq} is done`}</Typography>

      {/* streak flame */}
      <Box sx={{ position: "relative", mt: 2, mx: "auto", width: 128, height: 128, display: "grid", placeItems: "center" }}>
        <Box
          aria-hidden
          component={motion.span}
          animate={reduce ? undefined : { scale: [1, 1.12, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          sx={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,226,140,.75) 0%, rgba(255,226,140,0) 70%)" }}
        />
        <Box component={motion.div} {...pop(0.1)} sx={{ position: "relative", display: "grid", placeItems: "center" }}>
          <motion.span animate={reduce ? undefined : { rotate: [-4, 4, -4], scaleY: [1, 1.06, 1] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }} style={{ display: "inline-flex", transformOrigin: "50% 90%" }}>
            <LocalFireDepartmentRounded sx={{ fontSize: 112, color: "#ffd166", filter: "drop-shadow(0 6px 14px rgba(120,40,0,.45))" }} />
          </motion.span>
          <Box sx={{ position: "absolute", right: -6, bottom: 2, minWidth: 44, height: 44, px: 1, borderRadius: 999, display: "grid", placeItems: "center", bgcolor: "#fff", color: "#8a3b0f", fontSize: 22, fontWeight: 900, boxShadow: "0 6px 14px -6px rgba(120,40,0,.5)" }}>
            <CountUp value={mission.streak} />
          </Box>
        </Box>
      </Box>
      <Typography component="h2" sx={{ position: "relative", fontSize: { xs: 28, sm: 36 }, fontWeight: 850, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
        {mission.streak}-day streak!
      </Typography>

      <Stack direction="row" useFlexGap spacing={1} sx={{ position: "relative", justifyContent: "center", flexWrap: "wrap", mt: 2.5 }}>
        <Box component={motion.div} {...pop(0.35)} sx={{ px: 2, py: 1, borderRadius: 999, bgcolor: "#fff", color: "#8a3b0f", fontWeight: 850, fontSize: 18 }}>
          +50 XP
        </Box>
        <Box component={motion.div} {...pop(0.5)} sx={{ px: 2, py: 1, borderRadius: 999, bgcolor: "rgba(255,255,255,.2)", fontWeight: 750, fontSize: 18 }}>
          Level {mission.level}
        </Box>
        <Box component={motion.div} {...pop(0.6)} sx={{ px: 2, py: 1, borderRadius: 999, bgcolor: "rgba(255,255,255,.2)", fontWeight: 750, fontSize: 18 }}>
          {mission.xp} XP
        </Box>
      </Stack>

      <Typography sx={{ position: "relative", mt: 3, fontSize: { xs: 20, sm: 24 }, fontWeight: 750 }}>See you tomorrow!</Typography>
      <Typography sx={{ position: "relative", mt: 0.5, opacity: 0.9 }}>Come back every day to keep your flame burning.</Typography>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ position: "relative", mt: 3, justifyContent: "center" }}>
        <Button component={Link} href="/dashboard" size="large" endIcon={<ArrowForwardRounded />} sx={{ minHeight: 52, borderRadius: 999, px: 3, bgcolor: "#fff", color: "#8a3b0f", fontWeight: 800, textTransform: "none", fontSize: 17, "&:hover": { bgcolor: "#fff4ea" } }}>
          Back to home
        </Button>
        <Button component={Link} href="/talk" size="large" sx={{ minHeight: 52, borderRadius: 999, px: 3, color: "#fff", border: "1.5px solid rgba(255,255,255,.7)", fontWeight: 700, textTransform: "none", fontSize: 17 }}>
          Keep talking
        </Button>
      </Stack>
    </Box>
  );
}
