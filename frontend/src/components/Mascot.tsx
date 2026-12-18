"use client";
import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import Box from "@mui/material/Box";
import { useMood, type Mood } from "@/lib/mascot";

const fill = { transformBox: "fill-box", transformOrigin: "center" } as const;
const INK = "#1B1530";

/**
 * Lumi, the English-buddy owl. Pure SVG + motion (no image files).
 * Without a `mood` prop it follows the app-wide mood; `animated={false}` gives a still avatar for chat history.
 */
export default function Mascot({ size = 120, mood: fixed, animated = true, crop = "full", label = "Lumi, your English buddy" }: { size?: number | string; mood?: Mood; animated?: boolean; crop?: "full" | "head"; label?: string }) {
  const global = useMood();
  const reduce = useReducedMotion();
  const mood = fixed ?? global;
  const live = animated && !reduce;
  const id = useId().replace(/:/g, "");

  const talking = mood === "talking";
  const happy = mood === "happy";
  const thinking = mood === "thinking";
  const listening = mood === "listening";

  const blink = live && !happy ? { scaleY: [1, 1, 0.08, 1, 1] } : undefined;
  const blinkT = { duration: 4.6, repeat: Infinity, times: [0, 0.46, 0.5, 0.54, 1] };
  const pupil = thinking ? { x: 6, y: -6 } : listening ? { x: 0, y: 1 } : live ? { x: [0, 3, -3, 0], y: [0, 0, 1, 0] } : { x: 0, y: 0 };
  const pupilT = live && !thinking && !listening ? { duration: 7, repeat: Infinity, ease: "easeInOut" as const } : { type: "spring" as const, stiffness: 200, damping: 18 };

  const body = !live
    ? { y: 0, rotate: 0 }
    : happy
      ? { y: [0, -16, 0], rotate: [0, -4, 4, 0] }
      : talking
        ? { y: [0, -3, 0], scale: [1, 1.02, 1] }
        : thinking
          ? { y: [0, -2, 0], rotate: -6 }
          : { y: [0, -4, 0], rotate: 0 };
  const bodyT = happy ? { duration: 0.7, repeat: Infinity } : talking ? { duration: 0.45, repeat: Infinity } : { duration: 3.2, repeat: Infinity, ease: "easeInOut" as const };

  const wingL = live && happy ? { rotate: [0, -38, 0] } : { rotate: 0 };
  const wingR = live && happy ? { rotate: [0, 38, 0] } : { rotate: 0 };
  const jaw = live && talking ? { y: [0, 6, 0, 5, 0] } : { y: 0 };

  return (
    <Box role="img" aria-label={label} sx={{ width: size, height: size, flexShrink: 0, lineHeight: 0, overflow: "visible" }}>
      <svg viewBox={crop === "head" ? "30 20 140 130" : "0 0 200 200"} width="100%" height="100%" style={{ overflow: "visible" }} aria-hidden>
        <defs>
          <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8B6CFF" />
            <stop offset="1" stopColor="#5B3FD6" />
          </linearGradient>
          <linearGradient id={`w${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6F52F0" />
            <stop offset="1" stopColor="#4B2FC4" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="188" rx="50" ry="7" fill="#000" opacity="0.14" />
        <motion.g animate={body} transition={bodyT} style={fill}>
          {/* feet */}
          <ellipse cx="80" cy="178" rx="15" ry="7" fill="#FFB020" />
          <ellipse cx="120" cy="178" rx="15" ry="7" fill="#FFB020" />
          {/* wings */}
          <motion.g animate={wingL} transition={{ duration: 0.45, repeat: Infinity }} style={{ transformBox: "fill-box", transformOrigin: "85% 15%" }}>
            <ellipse cx="38" cy="122" rx="17" ry="36" fill={`url(#w${id})`} transform="rotate(12 38 122)" />
          </motion.g>
          <motion.g animate={wingR} transition={{ duration: 0.45, repeat: Infinity }} style={{ transformBox: "fill-box", transformOrigin: "15% 15%" }}>
            <ellipse cx="162" cy="122" rx="17" ry="36" fill={`url(#w${id})`} transform="rotate(-12 162 122)" />
          </motion.g>
          {/* body + belly */}
          <ellipse cx="100" cy="112" rx="66" ry="68" fill={`url(#b${id})`} />
          <ellipse cx="100" cy="134" rx="42" ry="42" fill="#F3EFFF" />
          <path d="M82 124q4 6 8 0M100 132q4 6 8 0M114 122q4 6 8 0M90 146q4 6 8 0M108 148q4 6 8 0" stroke="#C9BDF5" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* graduation cap */}
          <motion.g animate={live && listening ? { y: [-2, -7, -2] } : { y: 0 }} transition={{ duration: 0.8, repeat: Infinity }}>
            <polygon points="100,28 158,48 100,68 42,48" fill="#2E2468" stroke="#6C5BC9" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M70 58v14q30 14 60 0V58l-30 12z" fill="#3A2F85" />
            <motion.g animate={live ? { rotate: [0, 8, -4, 0] } : { rotate: 0 }} transition={{ duration: 2.4, repeat: Infinity }} style={{ transformBox: "fill-box", transformOrigin: "top" }}>
              <line x1="152" y1="50" x2="156" y2="80" stroke="#FFB020" strokeWidth="3" strokeLinecap="round" />
              <circle cx="156" cy="82" r="5" fill="#FFB020" />
            </motion.g>
          </motion.g>
          {/* eyes */}
          {happy ? (
            <g fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round">
              <path d="M56 96q20-26 40 0" />
              <path d="M104 96q20-26 40 0" />
            </g>
          ) : (
            <motion.g animate={blink} transition={blinkT} style={fill}>
              <motion.g animate={{ scale: listening ? 1.12 : 1 }} style={fill}>
                <circle cx="76" cy="92" r="24" fill="#fff" />
                <circle cx="124" cy="92" r="24" fill="#fff" />
                <motion.g animate={pupil} transition={pupilT}>
                  <circle cx="76" cy="94" r="12" fill={INK} />
                  <circle cx="124" cy="94" r="12" fill={INK} />
                  <circle cx="80" cy="89" r="4" fill="#fff" />
                  <circle cx="128" cy="89" r="4" fill="#fff" />
                </motion.g>
              </motion.g>
            </motion.g>
          )}
          {/* cheeks */}
          <circle cx="54" cy="112" r="8" fill="#FF8FB1" opacity="0.55" />
          <circle cx="146" cy="112" r="8" fill="#FF8FB1" opacity="0.55" />
          {/* beak */}
          <path d="M89 106h22l-11 12z" fill="#FFB020" />
          <motion.path d="M92 116h16l-8 9z" fill="#FF8A3D" animate={jaw} transition={{ duration: 0.45, repeat: Infinity }} />
        </motion.g>
        {/* thinking dots */}
        {thinking && (
          <g fill="#8B6CFF">
            {[0, 1, 2].map((i) => (
              <motion.circle key={i} cx={138 + i * 14} cy={26 - i * 3} r="5" animate={live ? { opacity: [0.2, 1, 0.2], y: [0, -4, 0] } : { opacity: 1 }} transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18 }} />
            ))}
          </g>
        )}
        {/* listening sound arcs */}
        {listening && (
          <g fill="none" stroke="#12C2A0" strokeWidth="5" strokeLinecap="round">
            {[0, 1].map((i) => (
              <motion.path key={i} d={`M${178 + i * 10} ${80 - i * 8}q${8 + i * 4} ${20 + i * 8} 0 ${40 + i * 16}`} animate={live ? { opacity: [0, 1, 0] } : { opacity: 1 }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.25 }} />
            ))}
          </g>
        )}
        {/* happy sparkles */}
        {happy &&
          [
            [30, 40],
            [172, 36],
            [176, 120],
          ].map(([x, y], i) => (
            <motion.path key={i} d={`M${x} ${y - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z`} fill="#FFB020" initial={{ scale: 0 }} animate={live ? { scale: [0, 1.2, 0], rotate: 90 } : { scale: 1 }} transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.25 }} style={fill} />
          ))}
      </svg>
    </Box>
  );
}
