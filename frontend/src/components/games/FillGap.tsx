"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Eyebrow } from "@/components/ui";
import { normAnswer, OptionButton, praise, useChoiceKeys, useOnce, Verdict } from "./choice";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, StartCard, useRound } from "./kit";

export type GapItem = { id: string; sentence: string; options: string[]; answer: string; why: string };

function Round({ item, onAnswer, onNext, last }: { item: GapItem; onAnswer: (r: { correct: boolean; choice: string }) => void; onNext: () => void; last: boolean }) {
  const [choice, setChoice] = useState<string | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const go = useOnce(onNext);
  const answered = choice !== null;
  const ok = answered && normAnswer(choice) === normAnswer(item.answer);
  const [before, after = ""] = item.sentence.split("___");
  const long = item.options.some((o) => o.length > 13);

  useEffect(() => {
    if (answered) nextRef.current?.focus();
  }, [answered]);

  function pick(o: string) {
    if (answered) return;
    setChoice(o);
    onAnswer({ correct: normAnswer(o) === normAnswer(item.answer), choice: o });
  }
  useChoiceKeys({ count: item.options.length, answered, onPick: (i) => pick(item.options[i]), onNext: go });

  return (
    <Box component={motion.div} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}>
      <Eyebrow color="text.secondary">{answered ? (ok ? "Fits perfectly" : "Here is the word that fits") : "Choose the word that fits the gap"}</Eyebrow>
      <Typography component="p" sx={{ mt: 2, mb: { xs: 3, md: 4 }, fontSize: { xs: 24, md: 34 }, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.45 }}>
        {before}
        <Box
          component="span"
          aria-label={answered ? item.answer : "blank"}
          sx={{
            display: "inline-block",
            minWidth: "3.2em",
            mx: 0.5,
            px: 1,
            textAlign: "center",
            borderBottom: "3px",
            borderBottomStyle: answered ? "solid" : "dashed",
            borderColor: answered ? (ok ? "sage.main" : "primary.main") : "text.disabled",
            bgcolor: answered ? (ok ? "sage.soft" : "primaryContainer.main") : "transparent",
            borderRadius: "10px 10px 0 0",
            color: answered ? (ok ? "sage.main" : "primaryContainer.contrastText") : "transparent",
            lineHeight: 1.3,
            transition: "background-color 250ms",
          }}
        >
          <AnimatePresence mode="wait">
            {answered ? (
              <Box component={motion.span} key="filled" className="serif" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 22 }} sx={{ display: "inline-block", fontWeight: 400, fontSize: "1.08em" }}>
                {item.answer}
              </Box>
            ) : (
              <span key="empty">&nbsp;</span>
            )}
          </AnimatePresence>
        </Box>
        {after}
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: long ? "1fr" : "1fr 1fr", sm: "1fr 1fr" }, gap: { xs: 1, md: 1.5 } }} role="group" aria-label="Options">
        {item.options.map((o, i) => (
          <OptionButton key={o} index={i} hotkey={i + 1} label={o} onClick={() => pick(o)} state={!answered ? "idle" : normAnswer(o) === normAnswer(item.answer) ? "right" : o === choice ? "wrong" : "rest"} />
        ))}
      </Box>

      {answered && (
        <Box sx={{ mt: 3.5 }}>
          <Verdict ok={ok} title={ok ? praise(item.id) : `Not quite: “${choice}” doesn’t fit here`}>
            <Typography className="serif" sx={{ fontSize: { xs: 20, md: 22 }, lineHeight: 1.3 }}>
              “{before}
              <Box component="span" sx={{ color: "sage.main", fontWeight: 600 }}>
                {item.answer}
              </Box>
              {after}”
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {item.why}
            </Typography>
          </Verdict>
          <Button ref={nextRef} variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={go} sx={{ mt: 3, width: { xs: "100%", sm: "auto" } }}>
            {last ? "See results" : "Next sentence"}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default function FillGap() {
  const g = useRound<GapItem>("gap");
  if (g.phase === "start")
    return (
      <StartCard
        title="Fill the"
        accent="Gap"
        how={["Each sentence has one missing word: a preposition, an article, a tense or a common Indian-English trap.", "Pick the option that fits (on a keyboard, press 1–4).", "Read the one-line reason, then move on."]}
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end") return <RoundEnd game="gap" result={g.result} local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }} error={g.saveError} onAgain={g.start} />;
  const item = g.item;
  if (!item) return null;
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <GameBar title="Fill the Gap" index={g.index} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} />
      <Round key={item.id} item={item} last={g.index + 1 >= g.items.length} onAnswer={(r) => g.record({ id: item.id, ...r })} onNext={() => g.next()} />
    </Box>
  );
}
