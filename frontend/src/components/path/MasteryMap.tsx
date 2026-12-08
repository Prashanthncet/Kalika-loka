"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckRounded from "@mui/icons-material/CheckRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import { label } from "@/lib/client";
import type { MapNode } from "./cefr";

const STEP = 100; // vertical distance between nodes
const BAND = 64; // extra space for a level heading
const TOP = 40;
const NODE = 56;

type Placed = MapNode & { x: number; y: number; band?: string; bandY?: number };

/** Lay nodes along a gentle S-curve; a level heading starts each level band. */
function layout(nodes: MapNode[], w: number): { placed: Placed[]; height: number } {
  const amp = Math.min(w * 0.26, 150);
  let y = TOP;
  let prevLevel = "";
  const placed = nodes.map((n, i) => {
    let band: string | undefined;
    let bandY: number | undefined;
    if (n.level !== prevLevel) {
      band = n.level;
      bandY = y + (i ? 6 : -10);
      y += BAND;
      prevLevel = n.level;
    }
    if (n.here) y += 34; // room for the "You are here" pill above the node
    const p: Placed = { ...n, x: w / 2 + amp * Math.sin(i * 1.05 + 0.4), y, band, bandY };
    y += STEP;
    return p;
  });
  return { placed, height: y - STEP + NODE / 2 + 36 };
}

/** Smooth path through the points: vertical-tangent cubic segments. */
function pathD(pts: { x: number; y: number }[]) {
  if (!pts.length) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const my = (b.y - a.y) / 2;
    d += ` C ${a.x} ${a.y + my}, ${b.x} ${b.y - my}, ${b.x} ${b.y}`;
  }
  return d;
}

const STATE_TEXT: Record<MapNode["state"], string> = { mastered: "Mastered", in_progress: "In progress", available: "Ready", locked: "Later" };

export default function MasteryMap({ nodes }: { nodes: MapNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { placed, height } = useMemo(() => layout(nodes, w), [nodes, w]);
  const hereIdx = placed.findIndex((p) => p.here);
  const doneUpTo = hereIdx >= 0 ? hereIdx : placed.every((p) => p.state === "mastered") ? placed.length - 1 : -1;
  const full = pathD(placed);
  const walked = doneUpTo > 0 ? pathD(placed.slice(0, doneUpTo + 1)) : "";

  return (
    <Box ref={ref} sx={{ position: "relative", width: "100%", height }} role="list" aria-label="Mastery map of lessons">
      <svg width={w} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }} aria-hidden>
        <path d={full} fill="none" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" style={{ stroke: "var(--mui-palette-divider)" }} />
        {walked && (
          <motion.path
            d={walked}
            fill="none"
            strokeWidth={5}
            strokeLinecap="round"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, ease: [0.2, 0, 0, 1], delay: 0.2 }}
            style={{ stroke: "var(--mui-palette-primary-main)" }}
          />
        )}
      </svg>

      {placed.map((p, i) => {
        const left = p.x > w / 2; // label goes on the roomier side
        const labelW = Math.max(110, (left ? p.x : w - p.x) - NODE / 2 - 18);
        const size = p.here ? NODE + 8 : NODE;
        return (
          <Box key={p.slug}>
            {p.band && (
              <Stack direction="row" spacing={1.5} sx={{ position: "absolute", left: 0, right: 0, top: p.bandY, alignItems: "center", pointerEvents: "none" }}>
                <Box sx={{ flex: 1, height: "1px", bgcolor: "divider" }} />
                <Typography className="serif" sx={{ fontSize: 19, color: "text.secondary", bgcolor: "surfaceContainerLow", px: 1 }}>
                  {label(p.band)}
                </Typography>
                <Box sx={{ flex: 1, height: "1px", bgcolor: "divider" }} />
              </Stack>
            )}

            <Box
              component={motion.div}
              role="listitem"
              initial={reduce ? false : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22, delay: Math.min(i, 14) * 0.06 }}
              sx={{ position: "absolute", left: p.x - size / 2, top: p.y - size / 2, width: size, height: size, zIndex: 2 }}
            >
              {p.here && (
                <>
                  <Box
                    component={motion.div}
                    aria-hidden
                    animate={reduce ? undefined : { scale: [1, 1.45], opacity: [0.45, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    sx={{ position: "absolute", inset: 0, borderRadius: "50%", bgcolor: "primary.main", opacity: 0.3 }}
                  />
                  <Box
                    component={motion.div}
                    animate={reduce ? undefined : { y: [0, -4, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                    sx={{ position: "absolute", left: "50%", bottom: "100%", mb: 1, whiteSpace: "nowrap" }}
                  >
                    <Box sx={{ transform: "translateX(-50%)", px: 1.25, py: 0.4, borderRadius: 100, bgcolor: "espresso", color: "#f4eee4", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", boxShadow: "0 8px 18px -10px rgba(0,0,0,.6)" }}>
                      You are here
                    </Box>
                  </Box>
                </>
              )}
              <Box
                component={Link}
                href={`/learn/${p.slug}`}
                aria-label={`${p.title}: ${STATE_TEXT[p.state]}`}
                sx={{
                  position: "relative",
                  display: "grid",
                  placeItems: "center",
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  textDecoration: "none",
                  transition: "transform 180ms, box-shadow 180ms",
                  "&:hover": { transform: "scale(1.08)" },
                  "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 3 },
                  ...(p.state === "mastered"
                    ? { bgcolor: "sage.main", color: "#fff", boxShadow: "0 10px 22px -14px rgba(40,70,45,.9)" }
                    : p.state === "in_progress"
                      ? { bgcolor: "background.paper", color: "primary.main", border: "3px solid", borderColor: "primary.main" }
                      : p.state === "available"
                        ? { bgcolor: p.here ? "primary.main" : "background.paper", color: p.here ? "primary.contrastText" : "primary.main", border: "2px solid", borderColor: "primary.main", boxShadow: p.here ? "0 14px 28px -14px rgba(180,95,43,.9)" : undefined }
                        : { bgcolor: "surfaceContainer", color: "text.disabled", border: "1px dashed", borderColor: "divider" }),
                }}
              >
                {p.state === "mastered" ? (
                  <CheckRounded />
                ) : p.state === "locked" ? (
                  <LockOutlined sx={{ fontSize: 20 }} />
                ) : p.state === "in_progress" && p.accuracy !== null ? (
                  <Typography sx={{ fontWeight: 800, fontSize: 14, color: "inherit" }}>{p.accuracy}%</Typography>
                ) : (
                  <PlayArrowRounded />
                )}
              </Box>
            </Box>

            <Box
              component={motion.div}
              initial={reduce ? false : { opacity: 0, x: left ? 8 : -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + Math.min(i, 14) * 0.06 }}
              sx={{
                position: "absolute",
                top: p.y - 22,
                width: labelW,
                ...(left ? { left: p.x - NODE / 2 - 14 - labelW, textAlign: "right" } : { left: p.x + NODE / 2 + 14 }),
                opacity: p.state === "locked" ? 0.6 : 1,
              }}
            >
              <Typography component={Link} href={`/learn/${p.slug}`} sx={{ display: "block", fontWeight: 720, fontSize: 14.5, lineHeight: 1.25, letterSpacing: "-0.01em", color: "text.primary", textDecoration: "none", "&:hover": { color: "primary.main" } }}>
                {p.title}
              </Typography>
              <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 0.25 }}>
                {p.topic} · {STATE_TEXT[p.state]}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
