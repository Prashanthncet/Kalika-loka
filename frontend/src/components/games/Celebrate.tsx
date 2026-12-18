"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import CheckRounded from "@mui/icons-material/CheckRounded";

const EMOJI = ["🎉", "✨", "🌟", "⭐", "🥳", "👏", "💯", "🎊", "💥", "😍", "🙌", "🏆"];
const FIRE = ["🔥", "⚡", "🚀", "💥", "🔥", "🌟"];
const PRAISE = ["Correct!", "Nice!", "Brilliant!", "Super!", "Well done!", "Perfect!", "Shabash!", "Sakkath!"];

type Bit = { id: number; e: string; x: number; to: number; peak: number; r: number; s: number; d: number; delay: number; rain: boolean };

function makeBits(seed: number, combo: number): Bit[] {
  const big = combo >= 3;
  const rain = combo >= 5;
  const pool = big ? [...EMOJI, ...FIRE, ...FIRE] : EMOJI;
  const n = rain ? 64 : big ? 44 : 30;
  return Array.from({ length: n }, (_, i) => {
    const fromTop = rain && i % 2 === 0;
    const x = fromTop ? Math.random() * 100 : 50 + (Math.random() - 0.5) * 18;
    return {
      id: seed * 1000 + i,
      e: pool[Math.floor(Math.random() * pool.length)],
      x,
      to: x + (Math.random() - 0.5) * 90,
      peak: 8 + Math.random() * 30,
      r: (Math.random() - 0.5) * 720,
      s: 0.7 + Math.random() * (big ? 0.6 : 0.4),
      d: 1.3 + Math.random() * 0.9,
      delay: Math.random() * (rain ? 0.5 : 0.15),
      rain: fromTop,
    };
  });
}

/** A tiny two-note chime (Web Audio, quiet). */
function chime(combo: number) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = combo >= 3 ? [784, 988, 1319] : [784, 1175];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
    setTimeout(() => void ctx.close(), 900);
  } catch {
    /* sound is a bonus */
  }
}

/**
 * Success burst for a right answer: a green glow, a springy "Correct!" badge, an emoji fountain
 * (a full emoji rain from ×5 combo), a soft chime and a little buzz on phones.
 * `fire` changes on every right answer; `combo` is the current streak.
 */
export function Celebrate({ fire, combo }: { fire: number; combo: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (!fire) return;
    }
    if (!fire) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one burst per right answer
    setShown(fire);
    chime(combo);
    if (typeof navigator !== "undefined") navigator.vibrate?.(combo >= 3 ? [20, 40, 20, 40, 30] : [18, 30, 18]);
    const t = setTimeout(() => setShown(0), 2300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to a new right answer
  }, [fire]);

  const bits = useMemo(() => (shown && !reduce ? makeBits(shown, combo) : []), [shown, reduce, combo]);
  const praise = combo >= 5 ? `Unstoppable ×${combo}` : combo >= 3 ? `On fire ×${combo}` : PRAISE[shown % PRAISE.length];

  return (
    <Box aria-hidden sx={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 1600, overflow: "hidden" }}>
      <AnimatePresence>
        {shown > 0 && (
          <Box
            key={`glow-${shown}`}
            component={motion.div}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, times: [0, 0.25, 1] }}
            sx={{ position: "absolute", inset: 0, background: combo >= 3 ? "radial-gradient(60% 50% at 50% 45%, rgba(226,147,88,.38), transparent 70%)" : "radial-gradient(60% 50% at 50% 45%, rgba(86,160,104,.34), transparent 70%)" }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shown > 0 && (
          <Box key={`badge-${shown}`} sx={{ position: "absolute", left: 0, right: 0, top: "34%", display: "flex", justifyContent: "center", zIndex: 2 }}>
            <Box
              component={motion.div}
              initial={{ scale: 0.3, opacity: 0, y: 30, rotate: -8 }}
              animate={{ scale: [0.3, 1.18, 1], opacity: 1, y: 0, rotate: [-8, 4, 0] }}
              exit={{ scale: 0.8, opacity: 0, y: -40, transition: { duration: 0.35 } }}
              transition={{ duration: 0.55, ease: [0.22, 1.4, 0.36, 1] }}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1.25,
                pl: 1,
                pr: 2.75,
                py: 1,
                borderRadius: 100,
                color: "#fff",
                fontWeight: 900,
                fontSize: { xs: 22, md: 28 },
                letterSpacing: "-0.02em",
                whiteSpace: "nowrap",
                background: combo >= 3 ? "linear-gradient(135deg,#e8743b,#c2410c)" : "linear-gradient(135deg,#4f9a63,#2f7a46)",
                boxShadow: combo >= 3 ? "0 18px 50px -12px rgba(194,65,12,.75), 0 0 0 6px rgba(255,255,255,.35)" : "0 18px 50px -12px rgba(47,122,70,.7), 0 0 0 6px rgba(255,255,255,.35)",
              }}
            >
              <Box component={motion.span} initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 0.12, duration: 0.45 }} sx={{ width: 40, height: 40, borderRadius: "50%", bgcolor: "rgba(255,255,255,.95)", color: combo >= 3 ? "#c2410c" : "#2f7a46", display: "grid", placeItems: "center" }}>
                <CheckRounded sx={{ fontSize: 30 }} />
              </Box>
              {praise}
            </Box>
          </Box>
        )}
      </AnimatePresence>

      {bits.map((b) => (
        <Box
          key={b.id}
          component={motion.span}
          initial={b.rain ? { left: `${b.x}vw`, top: "-8vh", opacity: 1, rotate: 0, scale: b.s } : { left: `${b.x}vw`, top: "62vh", opacity: 0, scale: 0.2, rotate: 0 }}
          animate={
            b.rain
              ? { top: "108vh", rotate: b.r, opacity: [1, 1, 0.9] }
              : {
                  left: `${b.to}vw`,
                  top: ["62vh", `${b.peak}vh`, "105vh"],
                  opacity: [0, 1, 1, 0],
                  scale: [0.2, b.s, b.s * 0.9],
                  rotate: b.r,
                }
          }
          transition={{ duration: b.rain ? b.d + 0.6 : b.d, delay: b.delay, ease: b.rain ? "easeIn" : [0.2, 0.7, 0.4, 1], times: b.rain ? undefined : [0, 0.35, 1] }}
          sx={{ position: "absolute", fontSize: { xs: 16, md: 20 }, lineHeight: 1, willChange: "transform, top, left", filter: "drop-shadow(0 4px 6px rgba(0,0,0,.18))" }}
        >
          {b.e}
        </Box>
      ))}
    </Box>
  );
}
