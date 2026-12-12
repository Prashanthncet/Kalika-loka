"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import InputBase from "@mui/material/InputBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import GraphicEqRounded from "@mui/icons-material/GraphicEqRounded";
import LightbulbOutlined from "@mui/icons-material/LightbulbOutlined";
import SlowMotionVideoRounded from "@mui/icons-material/SlowMotionVideoRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import { Eyebrow } from "@/components/ui";
import { hasSynthesis, sayAt, stopSpeaking } from "@/components/pronounce/speech";
import { normAnswer, praise, useOnce, Verdict } from "./choice";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, shake, StartCard, useRound } from "./kit";
import { alignSpelling, type SpellCol } from "./spellDiff";

export type SpellItem = { id: string; word: string; alt: string[]; meaning: string; kannada: string; tip: string };

const RATE = { normal: 0.85, slow: 0.45 };
const noop = () => () => {};
/** True when the browser can speak (checked after hydration, so the server render matches). */
const useCanSpeak = () => useSyncExternalStore(noop, hasSynthesis, () => true);

const isRight = (it: SpellItem, typed: string) => !!typed.trim() && [it.word, ...it.alt].some((w) => normAnswer(w) === normAnswer(typed));

function SpeakButton({ kind, active, onClick, disabled }: { kind: "normal" | "slow"; active: boolean; onClick: () => void; disabled: boolean }) {
  const big = kind === "normal";
  return (
    <Stack spacing={0.75} sx={{ alignItems: "center" }}>
      <ButtonBase
        onClick={onClick}
        disabled={disabled}
        aria-label={big ? "Hear the word again" : "Hear it slowly"}
        sx={{
          width: big ? { xs: 76, md: 88 } : { xs: 56, md: 64 },
          height: big ? { xs: 76, md: 88 } : { xs: 56, md: 64 },
          borderRadius: "50%",
          position: "relative",
          bgcolor: big ? "primary.main" : "paperRaised",
          color: big ? "primary.contrastText" : "primary.main",
          border: big ? "none" : "1.5px solid",
          borderColor: "primary.main",
          boxShadow: big ? "0 18px 40px -18px rgba(180,95,43,.8)" : "none",
          transition: "transform 120ms",
          "&:active": { transform: "scale(0.94)" },
          "&.Mui-disabled": { opacity: 0.4 },
          "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 3 },
        }}
      >
        {active && <Box component={motion.span} aria-hidden initial={{ scale: 1, opacity: 0.5 }} animate={{ scale: 1.45, opacity: 0 }} transition={{ duration: 1.1, repeat: Infinity }} sx={{ position: "absolute", inset: 0, borderRadius: "50%", border: 3, borderColor: "primary.main" }} />}
        {active ? <GraphicEqRounded sx={{ fontSize: big ? 38 : 26 }} /> : big ? <VolumeUpRounded sx={{ fontSize: 38 }} /> : <SlowMotionVideoRounded sx={{ fontSize: 26 }} />}
      </ButtonBase>
      <Typography variant="caption" color="text.secondary">
        {big ? "Play again" : "Slowly"}
      </Typography>
    </Stack>
  );
}

/**
 * The reveal, one column per letter, shown one by one.
 *   right: the word in green      diff: what you typed (top) over the right spelling (bottom)      show: just the word
 */
function Reveal({ cols, mode }: { cols: SpellCol[]; mode: "right" | "diff" | "show" }) {
  const cell = { width: { xs: 24, sm: 32 }, height: { xs: 34, sm: 42 }, display: "grid", placeItems: "center", borderRadius: "8px", fontWeight: 750, fontSize: { xs: 18, sm: 23 }, fontFamily: "var(--font-mono, ui-monospace, monospace)" } as const;
  const word = cols.map((c) => c.want).join("");
  const ok = mode === "right";
  return (
    <Box role="img" aria-label={ok ? `Every letter is right: ${word}` : `Correct spelling: ${word}`} sx={{ display: "flex", flexWrap: "wrap", gap: { xs: "4px", sm: "6px" }, rowGap: 1.5 }}>
      {cols.map((c, i) => {
        const bad = mode === "show" || c.kind !== "same";
        return (
          <Stack key={i} component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.055, type: "spring", stiffness: 500, damping: 28 }} spacing={0.5}>
            {mode === "diff" && (
              <Box
                sx={{
                  ...cell,
                  border: "1.5px",
                  borderStyle: c.kind === "missing" ? "dashed" : "solid",
                  borderColor: bad ? "primary.main" : "divider",
                  color: bad ? "primary.main" : "text.secondary",
                  bgcolor: bad && c.kind !== "missing" ? "primaryContainer.main" : "transparent",
                  textDecoration: c.kind === "sub" || c.kind === "extra" ? "line-through" : "none",
                  textDecorationThickness: 2,
                }}
              >
                {c.got || " "}
              </Box>
            )}
            <Box
              sx={{
                ...cell,
                border: "1.5px solid",
                borderColor: ok || !bad ? "sage.main" : c.kind === "extra" ? "transparent" : "primary.main",
                bgcolor: ok || !bad ? "sage.soft" : c.kind === "extra" ? "transparent" : "paperRaised",
                color: ok || !bad ? "sage.main" : "primary.main",
                boxShadow: bad && c.kind !== "extra" && !ok ? "0 0 0 3px rgba(226,147,88,.25)" : "none",
              }}
            >
              {c.want || " "}
            </Box>
          </Stack>
        );
      })}
    </Box>
  );
}

function Round({ item, onAnswer, onNext, last }: { item: SpellItem; onAnswer: (r: { correct: boolean; choice: string }) => void; onNext: () => void; last: boolean }) {
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<"normal" | "slow" | null>(null);
  const [nudge, setNudge] = useState(0);
  const canSpeak = useCanSpeak();
  const input = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const go = useOnce(onNext);
  const answered = checked !== null;
  const ok = answered && isRight(item, checked);

  const speak = useCallback(
    (kind: "normal" | "slow") => {
      if (!sayAt(item.word, RATE[kind], () => setSpeaking(null))) return;
      setSpeaking(kind);
      // some browsers never fire "end" (no voice installed): stop the pulsing after a while anyway
      setTimeout(() => setSpeaking((k) => (k === kind ? null : k)), kind === "slow" ? 6000 : 3500);
    },
    [item.word],
  );

  // Say the word as soon as it appears (the Start / Next tap counts as the user gesture browsers ask for).
  useEffect(() => {
    const t = setTimeout(() => speak("normal"), 300);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [speak]);

  useEffect(() => {
    if (answered) nextRef.current?.focus();
    else input.current?.focus({ preventScroll: true });
  }, [answered]);

  function check(e?: React.FormEvent) {
    e?.preventDefault();
    if (answered) return;
    if (!typed.trim()) {
      setNudge((n) => n + 1);
      input.current?.focus();
      return;
    }
    setChecked(typed);
    onAnswer({ correct: isRight(item, typed), choice: typed.trim() });
  }
  function giveUp() {
    if (answered) return;
    setChecked("");
    onAnswer({ correct: false, choice: typed.trim() });
  }

  // when right, show the accepted spelling the learner used (e.g. "neighbor"), letter case from the bank
  const matched = ok ? ([item.word, ...item.alt].find((w) => normAnswer(w) === normAnswer(checked)) ?? item.word) : item.word;
  const cols: SpellCol[] = !answered ? [] : ok || !checked ? [...matched].map((ch) => ({ kind: "same", got: ch, want: ch })) : alignSpelling(checked, item.word);
  return (
    <Box component={motion.div} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}>
      <Eyebrow color="text.secondary">{answered ? (ok ? "Spelled perfectly" : "Letter by letter") : "Listen, then type the word"}</Eyebrow>

      <Stack direction="row" sx={{ alignItems: "center", gap: { xs: 2, md: 3 }, mt: 2, mb: 2.5 }}>
        <SpeakButton kind="normal" active={speaking === "normal"} disabled={!canSpeak} onClick={() => speak("normal")} />
        <SpeakButton kind="slow" active={speaking === "slow"} disabled={!canSpeak} onClick={() => speak("slow")} />
        <Box sx={{ flex: 1, minWidth: 0, pl: { xs: 0.5, md: 1.5 }, borderLeft: "1px solid", borderColor: "divider", alignSelf: "stretch", display: "flex", flexDirection: "column", justifyContent: "center", ml: { xs: 0, md: 1 } }}>
          <Typography variant="caption" sx={{ color: "primary.main", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", pl: 1.5 }}>
            Meaning
          </Typography>
          <Typography sx={{ fontSize: { xs: 16, md: 19 }, lineHeight: 1.35, pl: 1.5 }}>{item.meaning}</Typography>
          {item.kannada && (
            <Typography className="kn" lang="kn" sx={{ fontSize: { xs: 15, md: 17 }, color: "text.secondary", pl: 1.5, mt: 0.25 }}>
              {item.kannada}
            </Typography>
          )}
        </Box>
      </Stack>
      {!canSpeak && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          This browser cannot speak words aloud, so use the meaning as your clue.
        </Typography>
      )}

      <Box component="form" onSubmit={check} noValidate autoComplete="off">
        <Box
          component={motion.div}
          key={nudge}
          animate={nudge ? shake : undefined}
          sx={{
            display: "flex",
            alignItems: "center",
            borderRadius: "18px",
            border: "2px solid",
            borderColor: answered ? (ok ? "sage.main" : "primary.main") : "divider",
            bgcolor: answered && ok ? "sage.soft" : "paperRaised",
            px: { xs: 2, md: 2.5 },
            transition: "border-color 200ms",
            "&:focus-within": answered ? {} : { borderColor: "primary.main", boxShadow: "0 0 0 4px rgba(226,147,88,.18)" },
          }}
        >
          <InputBase
            inputRef={input}
            value={answered ? checked || typed : typed}
            onChange={(e) => setTyped(e.target.value.replace(/\s+/g, " ").slice(0, 40))}
            readOnly={answered}
            placeholder="Type the spelling"
            fullWidth
            inputProps={{
              "aria-label": "Your spelling",
              autoCapitalize: "none",
              autoCorrect: "off",
              autoComplete: "off",
              spellCheck: false,
              enterKeyHint: "done",
              inputMode: "text",
              maxLength: 40,
              "data-gramm": "false",
            }}
            sx={{
              fontSize: { xs: 26, md: 32 },
              fontWeight: 700,
              letterSpacing: "0.04em",
              py: { xs: 1.25, md: 1.5 },
              color: answered ? (ok ? "sage.main" : "primary.main") : "text.primary",
              textDecoration: answered && !ok && checked ? "line-through" : "none",
              "& input::placeholder": { fontWeight: 500, letterSpacing: 0, opacity: 0.45 },
            }}
          />
        </Box>
        {!answered && (
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ mt: 2, gap: 1.25, alignItems: { sm: "center" } }}>
            <Button type="submit" variant="contained" size="large" sx={{ minWidth: 160 }}>
              Check spelling
            </Button>
            <Button onClick={giveUp} size="large" color="inherit" sx={{ color: "text.secondary" }}>
              Show me the word
            </Button>
          </Stack>
        )}
      </Box>

      {answered && (
        <Box sx={{ mt: 3 }}>
          <Verdict ok={ok} title={ok ? praise(item.id) : checked ? "Almost: compare letter by letter" : "Here is how it is spelled"}>
            {!ok && checked && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Top row: what you typed. Bottom row: the right spelling, with the letters to fix outlined.
              </Typography>
            )}
            <Box sx={{ my: 1 }}>
              <Reveal cols={cols} mode={ok ? "right" : checked ? "diff" : "show"} />
            </Box>
            <Stack direction="row" sx={{ gap: 1, mt: 2, alignItems: "flex-start" }}>
              <LightbulbOutlined sx={{ fontSize: 20, color: "primary.main", mt: 0.25 }} />
              <Typography color="text.secondary">{item.tip}</Typography>
            </Stack>
          </Verdict>
          <Button ref={nextRef} variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={go} sx={{ mt: 3, width: { xs: "100%", sm: "auto" } }}>
            {last ? "See results" : "Next word"}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default function SpellBee() {
  const g = useRound<SpellItem>("spell");
  if (g.phase === "start")
    return (
      <StartCard
        title="Spell"
        accent="Bee"
        how={["Listen to the word. Tap play again, or slowly, as often as you like.", "Use the meaning as a clue, and type the spelling. Capital letters don't matter.", "See every letter you missed, with a trick to remember it."]}
        note="Turn your sound on. Your browser speaks each word in the reading voice you chose (the voice button at the top)."
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end") return <RoundEnd game="spell" result={g.result} local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }} error={g.saveError} onAgain={g.start} />;
  const item = g.item;
  if (!item) return null;
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <GameBar title="Spell Bee" index={g.index} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} />
      <Round key={item.id} item={item} last={g.index + 1 >= g.items.length} onAnswer={(r) => g.record({ id: item.id, ...r })} onNext={() => g.next()} />
    </Box>
  );
}
