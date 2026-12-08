"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import { Eyebrow } from "@/components/ui";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, shake, StartCard, useRound } from "./kit";

export type DetectiveItem = { id: string; words: string[]; range: [number, number] | null; fix: string; options: string[]; why: string; corrected: string };

const fixLabel = (f: string) => (f.trim() ? f : "(remove it)");
const norm = (s: string) => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
const inRange = (it: DetectiveItem, i: number) => !!it.range && i >= it.range[0] && i <= it.range[1];

function Round({ item, onAnswer, onNext, last }: { item: DetectiveItem; onAnswer: (r: { correct: boolean; tap: number; choice: string }) => void; onNext: () => void; last: boolean }) {
  const [tap, setTap] = useState<number | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const spotted = tap !== null && inRange(item, tap);
  const needsChoice = spotted && item.options.length > 0 && choice === null;
  const done = tap !== null && !needsChoice;
  const fixedRight = spotted && (item.options.length === 0 || (choice !== null && norm(choice) === norm(item.fix)));

  useEffect(() => {
    if (done) nextRef.current?.focus();
  }, [done]);

  function onTap(i: number) {
    if (tap !== null) return;
    setTap(i);
    const ok = inRange(item, i);
    if (!ok) onAnswer({ correct: false, tap: i, choice: "" });
    else if (!item.options.length) onAnswer({ correct: true, tap: i, choice: item.fix });
  }
  function onChoose(c: string) {
    if (choice !== null || tap === null) return;
    setChoice(c);
    onAnswer({ correct: norm(c) === norm(item.fix), tap, choice: c });
  }

  const wrongText = item.range ? item.words.slice(item.range[0], item.range[1] + 1).join(" ").replace(/[.,!?;:]+$/, "") : "";
  return (
    <Box component={motion.div} key={item.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}>
      <Eyebrow color="text.secondary">{tap === null ? "Tap the word that is wrong" : needsChoice ? "Found it. Now pick the fix" : fixedRight ? "Case closed" : "Here is the culprit"}</Eyebrow>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 1, md: 1.25 }, mt: 2, mb: 3.5 }} role="group" aria-label="Sentence words">
        {item.words.map((w, i) => {
          const isTap = tap === i;
          const reveal = tap !== null && inRange(item, i);
          const missed = isTap && !reveal;
          return (
            <ButtonBase
              key={i}
              component={motion.button}
              nativeButton
              onClick={() => onTap(i)}
              disabled={tap !== null}
              aria-label={`Word ${i + 1}: ${w}`}
              {...(missed ? { animate: shake } : {})}
              whileTap={{ scale: 0.94 }}
              sx={{
                minHeight: 52,
                px: { xs: 1.75, md: 2.25 },
                borderRadius: "14px",
                fontSize: { xs: 19, md: 24 },
                fontWeight: 650,
                letterSpacing: "-0.01em",
                border: "1.5px solid",
                borderColor: reveal ? "primary.main" : missed ? "text.disabled" : "divider",
                bgcolor: reveal ? "primaryContainer.main" : "paperRaised",
                color: reveal ? "primaryContainer.contrastText" : missed ? "text.disabled" : "text.primary",
                textDecoration: reveal && done ? "line-through" : "none",
                textDecorationThickness: 2,
                boxShadow: tap === null ? "0 10px 20px -16px rgba(60,35,15,.6)" : "none",
                transition: "background-color 200ms, border-color 200ms, color 200ms",
                "&:hover": tap === null ? { borderColor: "primary.main", transform: "translateY(-2px)" } : {},
                "&.Mui-disabled": { color: reveal ? "primaryContainer.contrastText" : missed ? "text.disabled" : "text.primary" },
                "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
              }}
            >
              {w}
            </ButtonBase>
          );
        })}
      </Box>

      <AnimatePresence mode="wait">
        {needsChoice && (
          <Stack key="choices" component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.25 }}>
            {item.options.map((o) => (
              <Button key={o} variant="outlined" size="large" onClick={() => onChoose(o)} sx={{ justifyContent: { xs: "flex-start", sm: "center" }, fontWeight: 700, fontSize: 17, textTransform: "none" }}>
                {fixLabel(o)}
              </Button>
            ))}
          </Stack>
        )}
        {done && (
          <Box key="verdict" component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}>
            <Box sx={{ borderLeft: "3px solid", borderColor: fixedRight ? "sage.main" : "primary.main", pl: { xs: 2, md: 2.5 }, py: 0.5 }}>
              <Stack direction="row" sx={{ alignItems: "center", gap: 1, mb: 1 }}>
                {fixedRight && <CheckCircleRounded sx={{ color: "sage.main", fontSize: 22 }} />}
                <Typography sx={{ fontWeight: 800, color: fixedRight ? "sage.main" : "primary.main" }}>{fixedRight ? "Correct!" : spotted ? "Right word, different fix" : "Not that one"}</Typography>
              </Stack>
              <Typography sx={{ fontSize: { xs: 17, md: 19 }, lineHeight: 1.5 }}>
                <Box component="span" sx={{ textDecoration: "line-through", color: "primary.main", fontWeight: 650 }}>
                  {wrongText}
                </Box>
                <Box component="span" sx={{ mx: 1, color: "text.disabled" }}>
                  →
                </Box>
                <Box component="span" sx={{ color: "sage.main", fontWeight: 800 }}>
                  {fixLabel(item.fix)}
                </Box>
              </Typography>
              <Typography className="serif" sx={{ fontSize: { xs: 20, md: 22 }, mt: 1, lineHeight: 1.3 }}>
                “{item.corrected}”
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {item.why}
              </Typography>
            </Box>
            <Button ref={nextRef} variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={onNext} sx={{ mt: 3, width: { xs: "100%", sm: "auto" } }}>
              {last ? "See results" : "Next sentence"}
            </Button>
          </Box>
        )}
      </AnimatePresence>
    </Box>
  );
}

export default function ErrorDetective() {
  const g = useRound<DetectiveItem>("detective");
  if (g.phase === "start")
    return (
      <StartCard
        title="Error"
        accent="Detective"
        how={["Each sentence hides one mistake, often a common Indian-English habit.", "Tap the wrong word (or words).", "Pick the fix and read the one-line reason."]}
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end")
    return (
      <RoundEnd
        game="detective"
        result={g.result}
        local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }}
        error={g.saveError}
        onAgain={g.start}
        onAi={g.moreAi}
        aiBusy={g.aiBusy}
        aiError={g.aiError}
      />
    );
  const item = g.item;
  if (!item) return null;
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <GameBar title="Error Detective" index={g.index} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} ai={g.ai} />
      <Round key={item.id} item={item} last={g.index + 1 >= g.items.length} onAnswer={(r) => g.record({ id: item.id, ...r })} onNext={() => g.next()} />
    </Box>
  );
}
