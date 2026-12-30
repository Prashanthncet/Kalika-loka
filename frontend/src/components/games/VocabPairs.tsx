"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Eyebrow } from "@/components/ui";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, StartCard, useRound, type RoundRecord } from "./kit";

export type PairItem = { id: string; word: string; meaning: string; kannada: string };
type Card = { key: string; pairId: string; kind: "word" | "meaning"; text: string; kannada: string };

function deal(items: PairItem[]): Card[] {
  const cards: Card[] = items.flatMap((p) => [
    { key: `${p.id}-w`, pairId: p.id, kind: "word" as const, text: p.word, kannada: "" },
    { key: `${p.id}-m`, pairId: p.id, kind: "meaning" as const, text: p.meaning, kannada: p.kannada },
  ]);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function FlipCard({ card, open, matched, onFlip, index }: { card: Card; open: boolean; matched: boolean; onFlip: () => void; index: number }) {
  const face = { position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", p: { xs: 0.75, sm: 1.5 }, overflow: "hidden" } as const;
  return (
    <Box
      component={motion.button}
      type="button"
      onClick={onFlip}
      disabled={open || matched}
      aria-label={open || matched ? `${card.kind === "word" ? "Word" : "Meaning"}: ${card.text}${matched ? " (matched)" : ""}` : `Card ${index + 1}, face down`}
      initial={{ opacity: 0, y: 14, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: matched ? 0.96 : 1 }}
      transition={{ delay: index * 0.025, type: "spring", stiffness: 380, damping: 28 }}
      whileHover={!open && !matched ? { y: -3 } : undefined}
      whileTap={!open && !matched ? { scale: 0.95 } : undefined}
      sx={{ position: "relative", aspectRatio: { xs: "3 / 4", sm: "4 / 3" }, width: "100%", border: 0, p: 0, bgcolor: "transparent", cursor: open || matched ? "default" : "pointer", perspective: "900px", fontFamily: "inherit", "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 3, borderRadius: "16px" } }}
    >
      <Box component={motion.div} animate={{ rotateY: open || matched ? 180 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} sx={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
        {/* back of the card (face down) */}
        <Box sx={{ ...face, bgcolor: "primaryContainer.main", color: "primary.main", ".dark &": { bgcolor: "espresso", color: "#e29358" }, backgroundImage: "radial-gradient(circle at 30% 20%, rgba(226,147,88,.22), transparent 55%)" }}>
          <Typography className="serif" sx={{ fontSize: { xs: 24, sm: 30 }, color: "inherit" }}>
            ಕ
          </Typography>
        </Box>
        {/* face */}
        <Box
          sx={{
            ...face,
            transform: "rotateY(180deg)",
            flexDirection: "column",
            gap: 0.5,
            border: "1.5px solid",
            borderColor: matched ? "sage.main" : "primary.main",
            bgcolor: matched ? "sage.soft" : "paperRaised",
            color: matched ? "sage.main" : "text.primary",
          }}
        >
          {card.kind === "word" ? (
            <Typography sx={{ fontWeight: 800, fontSize: { xs: 15, sm: 20 }, letterSpacing: "-0.02em", color: "inherit", overflowWrap: "anywhere", lineHeight: 1.15 }}>{card.text}</Typography>
          ) : (
            <>
              <Typography sx={{ fontSize: { xs: 11.5, sm: 14 }, lineHeight: 1.25, color: "inherit", overflowWrap: "anywhere" }}>{card.text}</Typography>
              {card.kannada && (
                <Typography className="kn" lang="kn" sx={{ fontSize: { xs: 11.5, sm: 13.5 }, color: matched ? "inherit" : "text.secondary", lineHeight: 1.2 }}>
                  {card.kannada}
                </Typography>
              )}
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function Board({ items, onAttempt, onDone }: { items: PairItem[]; onAttempt: (r: RoundRecord) => void; onDone: (records: RoundRecord[]) => void }) {
  const cards = useMemo(() => deal(items), [items]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const records = useRef<RoundRecord[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  function flip(c: Card) {
    if (open.length >= 2 || open.includes(c.key) || matched.includes(c.pairId)) return;
    const nowOpen = [...open, c.key];
    setOpen(nowOpen);
    if (nowOpen.length < 2) return;
    const [a, b] = nowOpen.map((k) => cards.find((x) => x.key === k)!);
    const ok = a.pairId === b.pairId && a.kind !== b.kind;
    const rec = { id: a.pairId, correct: ok };
    records.current = [...records.current, rec];
    onAttempt(rec);
    if (ok) {
      const m = [...matched, a.pairId];
      setMatched(m);
      setOpen([]);
      if (m.length === items.length) timer.current = setTimeout(() => onDone(records.current), 700);
    } else timer.current = setTimeout(() => setOpen([]), 950);
  }

  return (
    <>
      <Eyebrow color="text.secondary">Flip two cards: find each word and its meaning</Eyebrow>
      <Box sx={{ mt: 2, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: { xs: 1, sm: 1.5, md: 2 } }}>
        {cards.map((c, i) => (
          <FlipCard key={c.key} card={c} index={i} open={open.includes(c.key)} matched={matched.includes(c.pairId)} onFlip={() => flip(c)} />
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }} aria-live="polite">
        {matched.length} of {items.length} pairs found
      </Typography>
    </>
  );
}

export default function VocabPairs() {
  const g = useRound<PairItem>("pairs");
  if (g.phase === "start")
    return (
      <StartCard
        title="Vocabulary"
        accent="Pairs"
        how={["Sixteen cards lie face down: eight words and their eight meanings.", "Flip two at a time. A word and its meaning stay open.", "Fewer misses means a longer combo and a bigger score."]}
        note="Uses the words you saved in Vocabulary first, topped up from the word bank."
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end") return <RoundEnd game="pairs" result={g.result} local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }} error={g.saveError} onAgain={g.start} />;
  if (g.items.length < 2)
    return (
      <Typography color="text.secondary" sx={{ textAlign: "center", py: 6 }}>
        Not enough words yet. Save a few words in Vocabulary first.
      </Typography>
    );
  const matches = g.records.filter((r) => r.correct).length;
  return (
    <Box sx={{ maxWidth: 820, mx: "auto" }}>
      <GameBar title="Vocabulary Pairs" index={matches} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} progressText={`${matches}/${g.items.length}`} />
      <Board key={g.items.map((x) => x.id).join()} items={g.items} onAttempt={g.record} onDone={(all) => g.finish(all.slice(-60), g.seconds)} />
    </Box>
  );
}
