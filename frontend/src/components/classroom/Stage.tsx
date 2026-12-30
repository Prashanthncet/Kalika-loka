"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckRounded from "@mui/icons-material/CheckRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import PanToolRounded from "@mui/icons-material/PanToolRounded";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Portrait } from "@/components/art/Portrait";
import type { PortraitName } from "@/components/art/names";
import { splitScripts } from "./native";
import { CAST, gradeQuiz, type DiscussionScene, type QuizScene, type SlideScene, type Speaker, type WhiteboardScene } from "./lesson";

/* Fixed "object" colours: a chalkboard is dark in both themes, chalk is cream. */
export const CHALK = "#f3ead6";
const BOARD = "linear-gradient(160deg, #23382d 0%, #1b2c23 55%, #172219 100%)";
const FRAME = "#5b3b24";
export const STAGE_TEXT = "#f4eee4";
export const STAGE_MUTED = "#cdbdaa";
export const STAGE_ACCENT = "#e29358";

const AVATAR_BG: Record<Speaker, string> = {
  teacher: "primary.main",
  arjun: "sage.main",
  meera: "#8a5a7a",
  student: "rgba(255,255,255,.14)",
  rohan: "#5a6f8f",
};

const PORTRAIT: Partial<Record<Speaker, PortraitName>> = { teacher: "kavya", arjun: "arjun", meera: "meera", rohan: "rohan" };

/** A person on stage: an illustrated portrait (or "You"), a pulsing ring while speaking, three dots while thinking. */
export function Person({ who, speaking, thinking, hand, size = 64, compact, showRole = true, adaptive }: { who: Speaker; speaking?: boolean; thinking?: boolean; hand?: boolean; size?: number; compact?: boolean; showRole?: boolean; adaptive?: boolean }) {
  const reduce = useReducedMotion();
  const c = CAST[who];
  return (
    <Stack spacing={0.75} sx={{ alignItems: "center", minWidth: 0, width: compact ? "auto" : size + 28 }} aria-label={`${c.name}${speaking ? ", speaking" : ""}`}>
      <Box sx={{ position: "relative", width: size, height: size }}>
        {speaking && !reduce && (
          <Box
            component={motion.span}
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut" }}
            sx={{ position: "absolute", inset: 0, borderRadius: "50%", border: `2px solid ${STAGE_ACCENT}` }}
          />
        )}
        <Box
          sx={{
            width: size,
            height: size,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            bgcolor: AVATAR_BG[who],
            color: "#fff",
            fontWeight: 800,
            fontSize: who === "student" ? size * 0.26 : size * 0.38,
            letterSpacing: "-0.02em",
            boxShadow: speaking ? `0 0 0 3px ${STAGE_ACCENT}, 0 12px 30px -10px rgba(226,147,88,.7)` : "0 10px 24px -14px rgba(0,0,0,.8)",
            border: who === "student" ? "1px dashed rgba(255,255,255,.35)" : "none",
            transition: "box-shadow 250ms",
            overflow: "hidden",
          }}
        >
          {PORTRAIT[who] ? <Portrait name={PORTRAIT[who]} speaking={speaking} /> : c.initials}
        </Box>
        {hand && (
          <Box component={motion.span} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} sx={{ position: "absolute", top: -8, right: -8, width: 26, height: 26, borderRadius: "50%", bgcolor: STAGE_ACCENT, display: "grid", placeItems: "center" }}>
            <PanToolRounded sx={{ fontSize: 15, color: "#24160f" }} />
          </Box>
        )}
        {thinking && (
          <Stack direction="row" spacing={0.4} sx={{ position: "absolute", bottom: -4, left: "50%", transform: "translateX(-50%)", px: 0.75, py: 0.4, borderRadius: 10, bgcolor: "#fbf8f2" }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} component={motion.span} animate={reduce ? {} : { opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: "primary.main" }} />
            ))}
          </Stack>
        )}
      </Box>
      {!compact && (
        <Box sx={{ textAlign: "center", minWidth: 0 }}>
          <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: adaptive ? "text.primary" : STAGE_TEXT, lineHeight: 1.2 }}>{c.name}</Typography>
          {showRole && <Typography sx={{ fontSize: 11, color: adaptive ? "text.secondary" : STAGE_MUTED, lineHeight: 1.2 }}>{c.role}</Typography>}
        </Box>
      )}
    </Stack>
  );
}

/** Caption strip under the stage, serif italic, with the speaker's name in small caps. */
export function Caption({ who, text, lang, live }: { who?: Speaker; text: string; lang?: "en" | "kn" | "te" | "hi"; live?: boolean }) {
  // Each paragraph gets its own script font: a reply can be an English sentence followed by a Kannada/Telugu line.
  const parts = splitScripts(text).map((p) => (p.lang === "en" && lang && lang !== "en" ? { ...p, lang } : p));
  const paras = parts.length ? parts : [{ text, lang: lang ?? "en" }];
  return (
    <Box aria-live="polite" sx={{ minHeight: { xs: 72, md: 64 }, px: { xs: 0.5, md: 1 }, display: "flex", gap: 1.5, alignItems: "baseline", flexWrap: "wrap" }}>
      {who && (
        <Typography component="span" sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: STAGE_ACCENT, flexShrink: 0 }}>
          {CAST[who].name}
        </Typography>
      )}
      <AnimatePresence mode="wait">
        <Box
          key={text.slice(0, 40)}
          component={motion.div}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          sx={{ m: 0, flex: "1 1 260px", minWidth: 0, display: "flex", flexDirection: "column", gap: 0.75 }}
        >
          {paras.map((p, i) => (
            <Typography
              key={i}
              component="p"
              lang={p.lang}
              className={p.lang === "en" ? "serif" : p.lang}
              sx={{ m: 0, fontSize: { xs: 18, md: 21 }, lineHeight: p.lang === "en" ? 1.35 : 1.6, color: STAGE_TEXT, fontStyle: p.lang === "en" ? undefined : "normal", overflowWrap: "anywhere" }}
            >
              {p.text}
              {live && i === paras.length - 1 && <Box component="span" sx={{ display: "inline-block", width: 8, height: 18, ml: 0.5, bgcolor: STAGE_ACCENT, verticalAlign: "text-bottom", animation: "kl-blink 1s steps(2) infinite", "@keyframes kl-blink": { "50%": { opacity: 0 } } }} />}
            </Typography>
          ))}
        </Box>
      </AnimatePresence>
    </Box>
  );
}

/** Slide: a paper card that slides in; bullets appear one by one. Accepts a partial (streaming) slide. */
export function SlideCard({ scene, title, showExample }: { scene: Partial<SlideScene>; title: string; showExample: boolean }) {
  const reduce = useReducedMotion();
  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { x: 40, opacity: 0, rotate: 0.6 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 160, damping: 22 }}
      sx={{ bgcolor: "#fbf8f2", color: "#1b1511", borderRadius: "20px", p: { xs: 2.5, md: 3.5 }, boxShadow: "0 30px 60px -30px rgba(0,0,0,.7)", minHeight: { md: 280 }, position: "relative" }}
    >
      <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: "#b45f2b" }}>Slide</Typography>
      <Typography component="h2" sx={{ fontWeight: 800, fontSize: { xs: 23, md: 30 }, letterSpacing: "-0.03em", lineHeight: 1.1, mt: 0.75, color: "#1b1511" }}>
        {scene.heading || title}
      </Typography>
      <Box component="ul" sx={{ pl: 2.5, my: 2, "& li": { mb: 1, fontSize: { xs: 15.5, md: 17 }, lineHeight: 1.45, color: "#1b1511" }, "& li::marker": { color: "#b45f2b" } }}>
        {(scene.bullets ?? []).map((b, i) => (
          <motion.li key={i} initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.18 }}>
            {b}
          </motion.li>
        ))}
      </Box>
      {scene.example && showExample && (
        <Box component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} sx={{ borderTop: "1px solid rgba(27,21,17,.12)", pt: 1.5 }}>
          <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#6b5d50" }}>Example</Typography>
          <Typography className="serif" sx={{ fontSize: { xs: 19, md: 22 }, color: "#b45f2b", lineHeight: 1.3 }}>
            {scene.example}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

/** Chalk text that "writes" itself: a left-to-right wipe plus a chalk underline stroke. */
function ChalkLine({ text, active, index, instant }: { text: string; active: boolean; index: number; instant: boolean }) {
  const dur = Math.min(2.6, 0.5 + text.length * 0.035);
  return (
    <Box sx={{ position: "relative", mb: { xs: 1.75, md: 2.25 }, display: "flex", gap: 1.5, alignItems: "baseline" }}>
      <Typography component="span" sx={{ color: "rgba(243,234,214,.45)", fontFamily: "inherit", fontSize: { xs: 15, md: 17 }, flexShrink: 0 }}>
        {index + 1}.
      </Typography>
      <Box sx={{ position: "relative", minWidth: 0 }}>
        <Typography
          component={motion.span}
          initial={instant ? false : { clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: dur, ease: "linear" }}
          sx={{ display: "inline", fontFamily: "inherit", fontSize: { xs: 19, md: 24 }, lineHeight: 1.35, color: CHALK, textShadow: "0 0 1px rgba(243,234,214,.6), 0 0 8px rgba(243,234,214,.12)", wordBreak: "break-word" }}
        >
          {text}
        </Typography>
        {active && (
          <Box component="svg" viewBox="0 0 200 8" preserveAspectRatio="none" sx={{ position: "absolute", left: 0, bottom: -6, width: "100%", height: 8, overflow: "visible" }} aria-hidden>
            <motion.path d="M2 5 C 50 2, 120 7, 198 3" fill="none" stroke={STAGE_ACCENT} strokeWidth={2.2} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: dur * 0.8, delay: instant ? 0 : dur * 0.6 }} />
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** Slate whiteboard: shows steps up to `reveal`, the newest one being written. */
export function ChalkBoard({ heading, steps, reveal, writing, children }: { heading: string; steps: { write: string }[]; reveal: number; writing?: boolean; children?: React.ReactNode }) {
  const reduce = !!useReducedMotion();
  return (
    <Box
      sx={{
        position: "relative",
        background: BOARD,
        border: `10px solid ${FRAME}`,
        borderRadius: "18px",
        boxShadow: "inset 0 0 60px rgba(0,0,0,.45), 0 30px 60px -30px rgba(0,0,0,.8)",
        p: { xs: 2.25, md: 3.5 },
        pb: { xs: 3.5, md: 4.5 },
        minHeight: { xs: 240, md: 320 },
        fontFamily: '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive',
        color: CHALK,
        overflow: "hidden",
      }}
    >
      <Typography sx={{ fontFamily: "inherit", fontSize: { xs: 20, md: 26 }, color: CHALK, borderBottom: "1px dashed rgba(243,234,214,.3)", pb: 1, mb: 2 }}>{heading}</Typography>
      {steps.slice(0, reveal).map((s, i) => (
        <ChalkLine key={i} index={i} text={s.write} active={i === reveal - 1 && !reduce} instant={reduce} />
      ))}
      {writing && <Typography sx={{ fontFamily: "inherit", color: "rgba(243,234,214,.5)", fontSize: 16 }}>…</Typography>}
      {children}
      {/* chalk ledge */}
      <Box sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 10, bgcolor: "rgba(0,0,0,.25)" }}>
        <Box sx={{ position: "absolute", right: 28, top: 2, width: 34, height: 6, borderRadius: 2, bgcolor: CHALK, opacity: 0.85 }} />
      </Box>
    </Box>
  );
}

export function WhiteboardView({ scene, title, reveal, writing }: { scene: Partial<WhiteboardScene>; title: string; reveal: number; writing?: boolean }) {
  const steps = (scene.steps ?? []).filter((s) => s && s.write);
  return <ChalkBoard heading={scene.heading || title} steps={steps} reveal={Math.min(reveal, steps.length)} writing={writing} />;
}

/** Quiz on paper cards, graded in the browser; `onChecked` reports picks to save and narrate. */
export function QuizBoard({ scene, result, onChecked }: { scene: QuizScene; result?: (number | null)[]; onChecked: (picks: (number | null)[]) => void }) {
  const [picks, setPicks] = useState<(number | null)[]>(() => result ?? scene.questions.map(() => null));
  const checked = !!result;
  const g = gradeQuiz(scene.questions, picks);
  return (
    <Stack spacing={1.5}>
      {scene.questions.map((q, qi) => (
        <Box key={qi} component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: qi * 0.08 }} sx={{ bgcolor: "#fbf8f2", color: "#1b1511", borderRadius: "18px", p: { xs: 2, md: 2.5 } }}>
          <Typography sx={{ fontWeight: 750, fontSize: { xs: 16, md: 17 }, color: "#1b1511", mb: 1.25 }}>
            <Box component="span" sx={{ color: "#b45f2b", mr: 1 }}>{qi + 1}.</Box>
            {q.q}
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1 }}>
            {q.options.map((o, oi) => {
              const picked = picks[qi] === oi;
              const right = checked && oi === q.answer;
              const wrong = checked && picked && oi !== q.answer;
              return (
                <Box
                  key={oi}
                  component="button"
                  type="button"
                  disabled={checked}
                  onClick={() => setPicks((p) => p.map((x, i) => (i === qi ? oi : x)))}
                  aria-pressed={picked}
                  sx={{
                    all: "unset",
                    boxSizing: "border-box",
                    cursor: checked ? "default" : "pointer",
                    minHeight: 46,
                    px: 1.75,
                    py: 1,
                    borderRadius: "14px",
                    border: "1.5px solid",
                    borderColor: right ? "#4f7a5a" : wrong ? "#b45f2b" : picked ? "#1b1511" : "rgba(27,21,17,.14)",
                    bgcolor: right ? "#dfe8d9" : wrong ? "#f6dccd" : picked ? "#f1e9dc" : "transparent",
                    color: "#1b1511",
                    fontSize: 15,
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    transition: "background 150ms, border-color 150ms",
                    "&:hover": checked ? {} : { borderColor: "#1b1511" },
                    "&:focus-visible": { outline: "2px solid #b45f2b", outlineOffset: 2 },
                  }}
                >
                  <Box component="span" sx={{ fontWeight: 800, color: "#6b5d50", width: 18 }}>{"ABCD"[oi]}</Box>
                  <Box component="span" sx={{ flex: 1 }}>{o}</Box>
                  {right && <CheckRounded sx={{ fontSize: 18, color: "#4f7a5a" }} />}
                  {wrong && <CloseRounded sx={{ fontSize: 18, color: "#b45f2b" }} />}
                </Box>
              );
            })}
          </Box>
          {checked && q.why && (
            <Typography sx={{ mt: 1.25, fontSize: 14, color: picks[qi] === q.answer ? "#3c6146" : "#6b5d50" }}>
              {picks[qi] === q.answer ? "Correct. " : "Not quite. "}
              {q.why}
            </Typography>
          )}
        </Box>
      ))}
      {!checked ? (
        <Button variant="contained" size="large" disabled={picks.some((p) => p === null)} onClick={() => onChecked(picks)} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
          Check my answers
        </Button>
      ) : (
        <Typography className="serif" sx={{ fontSize: 22, color: STAGE_TEXT }}>
          You got {g.correct} of {g.total}.
        </Typography>
      )}
    </Stack>
  );
}

/** Discussion: the teacher's question on a card, classmates' answers appear as they speak. */
export function DiscussionBoard({ scene, reveal, title, children }: { scene: Partial<DiscussionScene>; reveal: number; title: string; children?: React.ReactNode }) {
  return (
    <Stack spacing={1.5}>
      <Box component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} sx={{ bgcolor: "#fbf8f2", color: "#1b1511", borderRadius: "20px", p: { xs: 2.25, md: 3 } }}>
        <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: "#b45f2b" }}>Discussion · {title}</Typography>
        <Typography sx={{ fontWeight: 800, fontSize: { xs: 20, md: 25 }, letterSpacing: "-0.02em", lineHeight: 1.2, mt: 0.75, color: "#1b1511" }}>{scene.prompt || "…"}</Typography>
      </Box>
      <AnimatePresence>
        {(scene.turns ?? []).slice(0, reveal).filter((t) => t && t.line).map((t, i) => (
          <Box key={i} component={motion.div} initial={{ opacity: 0, x: i % 2 ? 16 : -16 }} animate={{ opacity: 1, x: 0 }} sx={{ display: "flex", gap: 1.25, alignItems: "flex-start", flexDirection: i % 2 ? "row-reverse" : "row" }}>
            <Person who={t.name === "Meera" ? "meera" : "arjun"} size={34} compact />
            <Box sx={{ bgcolor: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.12)", borderRadius: "16px", px: 1.75, py: 1.1, maxWidth: "85%" }}>
              <Typography sx={{ fontSize: 12, fontWeight: 750, color: STAGE_ACCENT }}>{t.name}</Typography>
              <Typography sx={{ fontSize: 15, color: STAGE_TEXT, lineHeight: 1.45 }}>{t.line}</Typography>
            </Box>
          </Box>
        ))}
      </AnimatePresence>
      {children}
    </Stack>
  );
}
