"use client";
import { useCallback, useEffect, useRef } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import { shake } from "./kit";

/** Shared pieces for the pick-one games (Fill the Gap, Word Sprint, Say It Right) and Spell Bee. */

/** Same normalising as the server's gradeChoice: case, spaces and curly quotes don't matter. */
export const normAnswer = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/** A ref that always holds the latest value (for timers and window listeners). */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Calls `onNext` at most once per item, however it is triggered (button, Enter, auto-advance). */
export function useOnce(onNext: () => void) {
  const fired = useRef(false);
  const latest = useLatest(onNext);
  return useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    latest.current();
  }, [latest]);
}

/**
 * Keyboard play: 1-4 picks an option; Enter moves on once answered.
 * Ignored while typing in a field, and Enter on a focused button is left to the button itself.
 */
export function useChoiceKeys({ count, answered, onPick, onNext }: { count: number; answered: boolean; onPick: (i: number) => void; onNext: () => void }) {
  const pick = useLatest(onPick);
  const next = useLatest(onNext);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (!answered) {
        const n = Number(e.key);
        if (Number.isInteger(n) && n >= 1 && n <= count) {
          e.preventDefault();
          pick.current(n - 1);
        }
      } else if (e.key === "Enter" && !(t instanceof HTMLButtonElement || t instanceof HTMLAnchorElement)) {
        e.preventDefault();
        next.current();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, answered, pick, next]);
}

export type OptionState = "idle" | "right" | "wrong" | "rest";

/** One answer button. After answering: the right answer turns green, a wrong pick shakes and is struck out. */
export function OptionButton({ label, hotkey, state, onClick, align = "center", size = "md", index = 0 }: { label: React.ReactNode; hotkey?: number; state: OptionState; onClick: () => void; align?: "center" | "left"; size?: "md" | "lg"; index?: number }) {
  const answered = state !== "idle";
  return (
    <ButtonBase
      component={motion.button}
      nativeButton
      onClick={onClick}
      disabled={answered}
      initial={{ opacity: 0, y: 10 }}
      animate={state === "wrong" ? { opacity: 1, y: 0, ...shake } : { opacity: state === "rest" ? 0.55 : 1, y: 0, scale: state === "right" ? [1, 1.04, 1] : 1 }}
      transition={{ delay: answered ? 0 : 0.05 + index * 0.04, duration: 0.3 }}
      whileTap={{ scale: 0.96 }}
      sx={{
        position: "relative",
        width: "100%",
        minHeight: size === "lg" ? { xs: 64, md: 76 } : 56,
        px: { xs: 2, md: 2.5 },
        py: 1.25,
        gap: 1.25,
        justifyContent: align === "left" ? "flex-start" : "center",
        textAlign: align,
        borderRadius: "16px",
        fontFamily: "inherit",
        fontSize: size === "lg" ? { xs: 20, md: 24 } : { xs: 16.5, md: 18 },
        fontWeight: align === "left" ? 550 : 700,
        lineHeight: 1.35,
        letterSpacing: "-0.01em",
        border: "1.5px solid",
        borderColor: state === "right" ? "sage.main" : state === "wrong" ? "primary.main" : "divider",
        bgcolor: state === "right" ? "sage.soft" : "paperRaised",
        color: state === "right" ? "sage.main" : state === "wrong" ? "primary.main" : "text.primary",
        boxShadow: state === "idle" ? "0 10px 20px -16px rgba(60,35,15,.6)" : "none",
        transition: "background-color 200ms, border-color 200ms, color 200ms",
        "&:hover": state === "idle" ? { borderColor: "primary.main" } : {},
        "&.Mui-disabled": { color: state === "right" ? "sage.main" : state === "wrong" ? "primary.main" : "text.primary" },
        "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
      }}
    >
      {hotkey !== undefined && (
        <Box
          component="span"
          aria-hidden
          sx={{
            display: { xs: "none", md: "inline-grid" },
            placeItems: "center",
            flex: "none",
            width: 24,
            height: 24,
            borderRadius: "7px",
            border: "1px solid",
            borderColor: "divider",
            fontSize: 12,
            fontWeight: 700,
            color: "text.secondary",
            ...(align === "center" ? { position: "absolute", left: 12, top: "50%", mt: "-12px" } : {}),
          }}
        >
          {hotkey}
        </Box>
      )}
      {state === "right" && align === "left" && <CheckCircleRounded sx={{ fontSize: 20, flex: "none" }} />}
      <Box component="span" sx={{ textDecoration: state === "wrong" ? "line-through" : "none", textDecorationThickness: 2, overflowWrap: "anywhere" }}>
        {label}
      </Box>
    </ButtonBase>
  );
}

/** The verdict strip shown after answering (green rule when right, accent rule when wrong). */
export function Verdict({ ok, title, children }: { ok: boolean; title: string; children?: React.ReactNode }) {
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}>
      <Box sx={{ borderLeft: "3px solid", borderColor: ok ? "sage.main" : "primary.main", pl: { xs: 2, md: 2.5 }, py: 0.5 }}>
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, mb: children ? 1 : 0 }}>
          {ok && <CheckCircleRounded sx={{ color: "sage.main", fontSize: 22 }} />}
          <Typography sx={{ fontWeight: 800, color: ok ? "sage.main" : "primary.main" }}>{title}</Typography>
        </Stack>
        {children}
      </Box>
    </Box>
  );
}

/** Small praise words so a run of right answers does not feel repetitive. */
const PRAISE = ["Correct!", "Nice!", "Spot on!", "Exactly!", "Well done!"];
export const praise = (seed: string) => PRAISE[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % PRAISE.length];
