"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import BoltRounded from "@mui/icons-material/BoltRounded";
import { normAnswer, OptionButton, praise, useChoiceKeys, useLatest, useOnce } from "./choice";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, StartCard, useRound } from "./kit";

export type SprintItem = { id: string; word: string; kind: "syn" | "ant"; options: string[]; answer: string };

/** How long the verdict stays before the next word slides in (a wrong answer stays longer, to be read). */
const AUTO_MS = { right: 750, wrong: 2000 };

function Round({ item, onAnswer, onNext, last }: { item: SprintItem; onAnswer: (r: { correct: boolean; choice: string }) => void; onNext: () => void; last: boolean }) {
  const [choice, setChoice] = useState<string | null>(null);
  const go = useOnce(onNext);
  const goLatest = useLatest(go);
  const answered = choice !== null;
  const ok = answered && normAnswer(choice) === normAnswer(item.answer);
  const syn = item.kind === "syn";

  useEffect(() => {
    if (!answered) return;
    const t = setTimeout(() => goLatest.current(), ok ? AUTO_MS.right : AUTO_MS.wrong);
    return () => clearTimeout(t);
  }, [answered, ok, goLatest]);

  function pick(o: string) {
    if (answered) return;
    setChoice(o);
    onAnswer({ correct: normAnswer(o) === normAnswer(item.answer), choice: o });
  }
  useChoiceKeys({ count: item.options.length, answered, onPick: (i) => pick(item.options[i]), onNext: go });

  return (
    <Box component={motion.div} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}>
      <Stack sx={{ alignItems: "center", textAlign: "center", pt: { xs: 1, md: 2 }, pb: { xs: 3, md: 4.5 } }}>
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            px: 1.75,
            py: 0.6,
            borderRadius: 100,
            fontWeight: 800,
            fontSize: 14,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            bgcolor: syn ? "sage.soft" : "primaryContainer.main",
            color: syn ? "sage.main" : "primaryContainer.contrastText",
          }}
        >
          {syn ? "Synonym?" : "Opposite?"}
        </Box>
        <Typography component="p" sx={{ mt: 1, fontSize: 15, color: "text.secondary" }}>
          {syn ? "Which word means the same as" : "Which word means the opposite of"}
        </Typography>
        <Typography component="p" className="serif" sx={{ fontSize: { xs: 56, md: 80 }, lineHeight: 1.05, letterSpacing: "-0.02em", mt: 0.5, overflowWrap: "anywhere" }}>
          {item.word}
        </Typography>
      </Stack>

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: { xs: 1, md: 1.5 }, maxWidth: 620, mx: "auto" }} role="group" aria-label="Options">
        {item.options.map((o, i) => (
          <OptionButton key={o} index={i} hotkey={i + 1} size="lg" label={o} onClick={() => pick(o)} state={!answered ? "idle" : normAnswer(o) === normAnswer(item.answer) ? "right" : o === choice ? "wrong" : "rest"} />
        ))}
      </Box>

      <Box sx={{ minHeight: 112, mt: 3, textAlign: "center" }} aria-live="polite">
        <AnimatePresence>
          {answered && (
            <Box component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              <Typography sx={{ fontWeight: 800, color: ok ? "sage.main" : "primary.main" }}>{ok ? praise(item.id) : "Not quite"}</Typography>
              <Typography sx={{ fontSize: { xs: 19, md: 21 }, mt: 0.5 }}>
                <b>{item.word}</b>{" "}
                <Box component="span" sx={{ color: "text.secondary", mx: 0.5 }}>
                  {syn ? "≈" : "↔"}
                </Box>{" "}
                <Box component="b" sx={{ color: "sage.main" }}>
                  {item.answer}
                </Box>
                <Box component="span" sx={{ color: "text.secondary", fontSize: 15, ml: 1 }}>
                  ({syn ? "same meaning" : "opposite"})
                </Box>
              </Typography>
              <Button size="small" endIcon={<ArrowForwardRounded />} onClick={go} sx={{ mt: 1 }}>
                {last ? "See results" : "Next"}
              </Button>
            </Box>
          )}
        </AnimatePresence>
      </Box>
    </Box>
  );
}

export default function WordSprint() {
  const g = useRound<SprintItem>("sprint");
  if (g.phase === "start")
    return (
      <StartCard
        title="Word"
        accent="Sprint"
        how={["A word appears with a question: Synonym? (same meaning) or Opposite?", "Tap the matching word, or press 1–4. The next word comes by itself.", "Keep a streak going: every answer in a row adds to your combo."]}
        note="Tip: switch on the timer for a real sprint."
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end") return <RoundEnd game="sprint" result={g.result} local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }} error={g.saveError} onAgain={g.start} />;
  const item = g.item;
  if (!item) return null;
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <GameBar title="Word Sprint" index={g.index} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} />
      <Round key={item.id} item={item} last={g.index + 1 >= g.items.length} onAnswer={(r) => g.record({ id: item.id, ...r })} onNext={() => g.next()} />
      <Stack direction="row" sx={{ justifyContent: "center", alignItems: "center", gap: 0.5, color: "text.disabled", mt: 1 }}>
        <BoltRounded sx={{ fontSize: 16 }} />
        <Typography variant="caption">Right answers in a row build your combo</Typography>
      </Stack>
    </Box>
  );
}
