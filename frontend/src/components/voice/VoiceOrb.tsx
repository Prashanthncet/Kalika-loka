"use client";
import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import MicRounded from "@mui/icons-material/MicRounded";
import { useReducedMotion } from "motion/react";
import type { VoicePhase } from "./useHandsFree";

const SHAPE = [0.55, 0.85, 1, 0.85, 0.55];

/** Colours per state, from the theme's CSS variables so dark mode follows automatically. */
const P = "var(--mui-palette-primary-main)";
const PL = "var(--mui-palette-primary-light)";
const PD = "var(--mui-palette-primary-dark)";
const SAGE = "var(--mui-palette-sage-main)";
const INK = "var(--mui-palette-ink)";
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

const LOOK: Record<VoicePhase, { face: string; glow: string; ring: string }> = {
  idle: { face: `linear-gradient(150deg, ${PL}, ${P} 55%, ${PD})`, glow: mix(P, 38), ring: mix(P, 30) },
  starting: { face: `linear-gradient(150deg, ${PL}, ${P} 55%, ${PD})`, glow: mix(P, 30), ring: mix(P, 30) },
  listening: { face: `linear-gradient(150deg, ${PL}, ${P} 50%, ${PD})`, glow: mix(P, 60), ring: mix(P, 55) },
  transcribing: { face: `linear-gradient(150deg, ${P}, ${PD})`, glow: mix(P, 30), ring: mix(P, 35) },
  thinking: { face: INK, glow: mix(P, 26), ring: mix(SAGE, 45) },
  speaking: { face: `linear-gradient(150deg, ${SAGE}, ${P} 85%)`, glow: mix(SAGE, 55), ring: mix(SAGE, 55) },
};

/**
 * The big hands-free microphone. A soft glow and a ring breathe with the live level (the learner's voice
 * while listening, the tutor's while speaking); wave bars inside; a turning shimmer while thinking.
 * Animations write straight to the DOM each frame, so nothing re-renders at 60 fps.
 */
export default function VoiceOrb({ phase, level, onClick, label, disabled }: { phase: VoicePhase; level: { current: number }; onClick: () => void; label: string; disabled?: boolean }) {
  const reduce = useReducedMotion();
  const glow = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const live = phase === "listening" || phase === "speaking";

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    let smooth = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const s = (t - t0) / 1000;
      const target = live ? level.current : phase === "thinking" || phase === "transcribing" ? 0.16 + 0.08 * Math.sin(s * 3) : 0.08 + 0.05 * Math.sin(s * 1.6);
      smooth += (target - smooth) * 0.22;
      if (glow.current) {
        glow.current.style.transform = `scale(${0.92 + smooth * 0.7})`;
        glow.current.style.opacity = String(Math.min(1, 0.45 + smooth * 0.9));
      }
      if (ring.current) ring.current.style.transform = `scale(${1 + smooth * 0.28})`;
      bars.current.forEach((b, i) => {
        if (!b) return;
        const wobble = 0.7 + 0.3 * Math.sin(s * 9 + i * 1.7);
        b.style.transform = `scaleY(${Math.max(0.16, Math.min(1, (0.12 + smooth * 1.9) * SHAPE[i] * wobble))})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, live, level, reduce]);

  const look = LOOK[phase];
  const busy = phase === "thinking" || phase === "transcribing" || phase === "starting";

  return (
    <Box sx={{ position: "relative", width: { xs: 118, sm: 156 }, height: { xs: 118, sm: 156 }, display: "grid", placeItems: "center", flexShrink: 0 }}>
      {/* living glow */}
      <Box
        component="span"
        ref={glow}
        aria-hidden
        sx={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${look.glow} 0%, ${look.glow} 30%, transparent 70%)`,
          filter: "blur(6px)",
          opacity: reduce ? (live ? 0.9 : 0.6) : 0.6,
          transition: "background 400ms",
          willChange: "transform, opacity",
        }}
      />
      {/* level ring */}
      <Box
        component="span"
        ref={ring}
        aria-hidden
        sx={{ position: "absolute", inset: { xs: 13, sm: 20 }, borderRadius: "50%", border: "2px solid", borderColor: look.ring, transition: "border-color 400ms", willChange: "transform" }}
      />
      {/* thinking shimmer */}
      {busy && (
        <Box
          component="span"
          aria-hidden
          sx={{
            position: "absolute",
            inset: { xs: 11, sm: 18 },
            borderRadius: "50%",
            background: `conic-gradient(from 0deg, transparent 0deg, ${P} 70deg, ${SAGE} 140deg, transparent 220deg)`,
            mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
            animation: reduce ? "none" : "klOrbSpin 1.3s linear infinite",
            "@keyframes klOrbSpin": { to: { transform: "rotate(360deg)" } },
          }}
        />
      )}
      <ButtonBase
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={phase !== "idle"}
        sx={{
          position: "relative",
          width: { xs: 80, sm: 96 },
          height: { xs: 80, sm: 96 },
          borderRadius: "50%",
          overflow: "hidden",
          background: look.face,
          color: phase === "thinking" ? "background.default" : "primary.contrastText",
          boxShadow: "0 18px 40px -16px rgba(120,60,20,.6), inset 0 1px 0 rgba(255,255,255,.25)",
          transition: "background 350ms, transform 140ms",
          "&:active": { transform: "scale(0.94)" },
          "&.Mui-disabled": { background: "var(--mui-palette-surfaceContainerHigh)", color: "text.disabled", boxShadow: "none" },
          "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 6 },
        }}
      >
        {/* thinking: a soft light sweeping across the face */}
        {phase === "thinking" && !reduce && (
          <Box
            component="span"
            aria-hidden
            sx={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(110deg, transparent 30%, rgba(255,255,255,.22) 50%, transparent 70%)",
              backgroundSize: "250% 100%",
              animation: "klOrbShimmer 1.6s ease-in-out infinite",
              "@keyframes klOrbShimmer": { from: { backgroundPosition: "130% 0" }, to: { backgroundPosition: "-30% 0" } },
            }}
          />
        )}
        {phase === "idle" || phase === "starting" ? (
          <MicRounded sx={{ fontSize: { xs: 38, sm: 44 } }} />
        ) : (
          <Box aria-hidden sx={{ display: "flex", alignItems: "center", gap: "5px", height: 38 }}>
            {SHAPE.map((h, i) => (
              <Box
                key={i}
                component="span"
                ref={(el: HTMLSpanElement | null) => {
                  bars.current[i] = el;
                }}
                sx={{
                  width: 6,
                  height: 38,
                  borderRadius: 6,
                  bgcolor: "currentColor",
                  opacity: busy ? 0.75 : 1,
                  transform: `scaleY(${reduce ? (live ? h * 0.7 : 0.2) : 0.2})`,
                  transformOrigin: "center",
                }}
              />
            ))}
          </Box>
        )}
      </ButtonBase>
    </Box>
  );
}
