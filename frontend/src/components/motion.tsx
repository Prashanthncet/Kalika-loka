"use client";
import { animate, motion, MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";

/** Respect the OS "reduce motion" setting everywhere. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const EASE = [0.22, 1, 0.36, 1] as const; // editorial ease-out (matches the UI kit)

/** Enter animation for a block; `index` staggers siblings. */
export function Reveal({ children, index = 0, y = 16 }: { children: React.ReactNode; index?: number; y?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: index * 0.06, ease: EASE }} style={{ height: "100%" }}>
      {children}
    </motion.div>
  );
}

/** Card that lifts on hover and presses on tap (touch devices get the press only). */
export function Lift({ children }: { children: React.ReactNode }) {
  return (
    <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} style={{ height: "100%" }}>
      {children}
    </motion.div>
  );
}

/** Counts up to `value` when it appears or changes. */
export function CountUp({ value, duration = 0.9 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      setShown(value); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    const c = animate(from.current, value, { duration, ease: "easeOut", onUpdate: (v) => setShown(Math.round(v)) });
    from.current = value;
    return () => c.stop();
  }, [value, duration, reduce]);
  return <>{shown}</>;
}

/** Circular progress that draws itself. `children` sits in the middle. */
export function ProgressRing({ value, size = 132, stroke = 12, label, children }: { value: number; size?: number; stroke?: number; label: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <Box role="img" aria-label={`${label}: ${pct}%`} sx={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: "var(--mui-palette-surfaceContainerHigh)" }} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.15 }}
          style={{ stroke: "var(--mui-palette-primary-main)" }}
        />
      </svg>
      <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>{children}</Box>
    </Box>
  );
}

/** Small celebratory burst (no dependency). Mount it to fire once; it removes itself. Skipped for reduced motion. */
export function Confetti({ fire }: { fire: number }) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const [bits, setBits] = useState<{ id: number; x: number; y: number; r: number; c: string; s: number }[]>([]);
  useEffect(() => {
    if (!fire || reduce) return;
    // editorial palette: terracotta, amber, sage, espresso, sand
    const colors = [theme.vars?.palette.primary.main ?? "#b45f2b", "#e29358", "#4f7a5a", "#3a2519", "#d9c3a3"];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBits(Array.from({ length: 36 }, (_, i) => ({ id: fire * 100 + i, x: (Math.random() - 0.5) * 360, y: -(120 + Math.random() * 220), r: Math.random() * 540 - 270, c: colors[i % colors.length], s: 6 + Math.random() * 6 })));
    const t = setTimeout(() => setBits([]), 1800);
    return () => clearTimeout(t);
  }, [fire, reduce, theme]);
  return (
    <Box aria-hidden sx={{ position: "fixed", left: "50%", top: "55%", width: 0, height: 0, pointerEvents: "none", zIndex: 2000 }}>
      {bits.map((b) => (
        <motion.span
          key={b.id}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 320], opacity: [1, 1, 0], rotate: b.r, scale: 0.8 }}
          transition={{ duration: 1.6, ease: "easeOut", times: [0, 0.4, 1] }}
          style={{ position: "absolute", width: b.s, height: b.s * 0.6, background: b.c, borderRadius: 2 }}
        />
      ))}
    </Box>
  );
}
