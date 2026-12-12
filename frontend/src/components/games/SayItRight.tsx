"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import { Eyebrow } from "@/components/ui";
import { normAnswer, OptionButton, praise, useChoiceKeys, useOnce, Verdict } from "./choice";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, StartCard, useRound } from "./kit";

export type PoliteItem = { id: string; situation: string; options: string[]; answer: string; why: string };

function Round({ item, onAnswer, onNext, last }: { item: PoliteItem; onAnswer: (r: { correct: boolean; choice: string }) => void; onNext: () => void; last: boolean }) {
  const [choice, setChoice] = useState<string | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const go = useOnce(onNext);
  const answered = choice !== null;
  const ok = answered && normAnswer(choice) === normAnswer(item.answer);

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
      <Box sx={{ position: "relative", bgcolor: "surfaceContainerLow", border: "1px solid", borderColor: "divider", borderRadius: "20px", p: { xs: 2.25, md: 3 }, mb: { xs: 2.5, md: 3 } }}>
        <Stack direction="row" sx={{ alignItems: "center", gap: 0.75, mb: 1 }}>
          <ChatBubbleOutlineRounded sx={{ fontSize: 16, color: "primary.main" }} />
          <Eyebrow sx={{ lineHeight: 1.4 }}>The situation</Eyebrow>
        </Stack>
        <Typography className="serif" sx={{ fontSize: { xs: 22, md: 28 }, lineHeight: 1.25 }}>
          {item.situation}
        </Typography>
      </Box>
      <Eyebrow color="text.secondary">{answered ? (ok ? "That's how to say it" : "Here is the most natural choice") : "What is the most natural, polite thing to say?"}</Eyebrow>
      <Stack spacing={1.25} sx={{ mt: 1.5 }} role="group" aria-label="Options">
        {item.options.map((o, i) => (
          <OptionButton key={o} index={i} hotkey={i + 1} align="left" label={`“${o}”`} onClick={() => pick(o)} state={!answered ? "idle" : normAnswer(o) === normAnswer(item.answer) ? "right" : o === choice ? "wrong" : "rest"} />
        ))}
      </Stack>
      {answered && (
        <Box sx={{ mt: 3.5 }}>
          <Verdict ok={ok} title={ok ? praise(item.id) : "Not the best choice"}>
            <Typography sx={{ fontSize: { xs: 16.5, md: 17.5 }, lineHeight: 1.5 }}>{item.why}</Typography>
          </Verdict>
          <Button ref={nextRef} variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={go} sx={{ mt: 3, width: { xs: "100%", sm: "auto" } }}>
            {last ? "See results" : "Next situation"}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default function SayItRight() {
  const g = useRound<PoliteItem>("polite");
  if (g.phase === "start")
    return (
      <StartCard
        title="Say It"
        accent="Right"
        how={["Read a real situation from college or work: an email to a professor, an interview, the bank, the hostel, the railway counter.", "Choose the most natural, polite English.", "Read why it works, and notice the Indian-English habits to avoid."]}
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end") return <RoundEnd game="polite" result={g.result} local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }} error={g.saveError} onAgain={g.start} />;
  const item = g.item;
  if (!item) return null;
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <GameBar title="Say It Right" index={g.index} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} />
      <Round key={item.id} item={item} last={g.index + 1 >= g.items.length} onAnswer={(r) => g.record({ id: item.id, ...r })} onNext={() => g.next()} />
    </Box>
  );
}
