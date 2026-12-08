"use client";
import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import MicRounded from "@mui/icons-material/MicRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import { motion, useReducedMotion } from "motion/react";

const BARS = 9;

/** Level meter: real mic level when available, else a gentle idle animation. Updates the DOM directly (no re-render per frame). */
export function LevelMeter({ active, level, live }: { active: boolean; level: { current: number }; live: boolean }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!active || reduce) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const l = live ? level.current : 0.25 + 0.15 * Math.sin((t - t0) / 260);
      bars.current.forEach((b, i) => {
        if (!b) return;
        const shape = 1 - Math.abs(i - (BARS - 1) / 2) / BARS; // taller in the middle
        const wobble = 0.6 + 0.4 * Math.sin((t - t0) / 120 + i * 1.3);
        b.style.transform = `scaleY(${Math.max(0.12, Math.min(1, l * shape * wobble * 1.8))})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, level, live, reduce]);
  return (
    <Box aria-hidden sx={{ display: "flex", alignItems: "center", gap: "5px", height: 36, opacity: active ? 1 : 0.35, transition: "opacity 300ms" }}>
      {Array.from({ length: BARS }).map((_, i) => (
        <Box
          key={i}
          component="span"
          ref={(el: HTMLSpanElement | null) => {
            bars.current[i] = el;
          }}
          sx={{ width: 4, height: 36, borderRadius: 4, bgcolor: active ? "primary.main" : "text.disabled", transform: "scaleY(0.12)", transformOrigin: "center", transition: active ? "none" : "transform 300ms" }}
        />
      ))}
    </Box>
  );
}

/** The big centred microphone. Breathing rings while listening; a stop square to finish early. */
export default function MicButton({ listening, disabled, onClick, label }: { listening: boolean; disabled?: boolean; onClick: () => void; label: string }) {
  const reduce = useReducedMotion();
  return (
    <Box sx={{ position: "relative", width: { xs: 92, sm: 112 }, height: { xs: 92, sm: 112 }, display: "grid", placeItems: "center" }}>
      {listening &&
        !reduce &&
        [0, 1].map((i) => (
          <Box
            key={i}
            component={motion.span}
            aria-hidden
            initial={{ scale: 1, opacity: 0.45 }}
            animate={{ scale: [1, 1.45], opacity: [0.4, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, delay: i * 1.2, ease: "easeOut" }}
            sx={{ position: "absolute", inset: 8, borderRadius: "50%", bgcolor: "primary.main" }}
          />
        ))}
      <ButtonBase
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={listening}
        sx={{
          position: "relative",
          width: { xs: 78, sm: 96 },
          height: { xs: 78, sm: 96 },
          borderRadius: "50%",
          bgcolor: listening ? "ink" : "primary.main",
          color: listening ? "background.default" : "primary.contrastText",
          boxShadow: "0 22px 44px -18px rgba(120,60,20,.55)",
          transition: "background-color 250ms, transform 120ms",
          "&:active": { transform: "scale(0.94)" },
          "&.Mui-disabled": { bgcolor: "surfaceContainerHigh", color: "text.disabled", boxShadow: "none" },
          "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 4 },
        }}
      >
        {listening ? <StopRounded sx={{ fontSize: 40 }} /> : <MicRounded sx={{ fontSize: 42 }} />}
      </ButtonBase>
    </Box>
  );
}
