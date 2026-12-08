"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import BackspaceOutlined from "@mui/icons-material/BackspaceOutlined";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import LightbulbOutlined from "@mui/icons-material/LightbulbOutlined";
import { Eyebrow } from "@/components/ui";
import { GameBar, RoundEnd, SECONDS_PER_ITEM, shake, StartCard, useRound } from "./kit";

export type OrderItem = { id: string; tiles: string[]; answer: string; alt: string[]; hint: string };

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
export const isOrderCorrect = (it: Pick<OrderItem, "answer" | "alt">, words: string[]) => [it.answer, ...it.alt].some((s) => norm(s) === norm(words.join(" ")));

const tileSx = (state: "pool" | "placed" | "right" | "wrong") => ({
  minHeight: 50,
  px: { xs: 1.75, md: 2 },
  borderRadius: "14px",
  fontSize: { xs: 18, md: 21 },
  fontWeight: 650,
  border: "1.5px solid",
  cursor: state === "right" || state === "wrong" ? "default" : "grab",
  borderColor: state === "right" ? "sage.main" : state === "wrong" ? "primary.main" : state === "placed" ? "text.primary" : "divider",
  bgcolor: state === "right" ? "sage.soft" : "paperRaised",
  color: state === "right" ? "sage.main" : "text.primary",
  boxShadow: state === "pool" ? "0 10px 20px -16px rgba(60,35,15,.6)" : "none",
  fontFamily: "inherit",
  touchAction: "none",
  userSelect: "none" as const,
  "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
});

function Round({ item, onAnswer, onNext, last }: { item: OrderItem; onAnswer: (r: { correct: boolean; tiles: string[] }) => void; onNext: () => void; last: boolean }) {
  const [placed, setPlaced] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [hint, setHint] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const pool = item.tiles.map((_, i) => i).filter((i) => !placed.includes(i));
  const full = placed.length === item.tiles.length;
  const words = placed.map((i) => item.tiles[i]);

  useEffect(() => {
    if (checked !== null) nextRef.current?.focus();
  }, [checked]);

  const place = (i: number) => checked === null && setPlaced((p) => (p.includes(i) ? p : [...p, i]));
  const unplace = (i: number) => checked === null && setPlaced((p) => p.filter((x) => x !== i));
  function check() {
    if (!full || checked !== null) return;
    const ok = isOrderCorrect(item, words);
    setChecked(ok);
    onAnswer({ correct: ok, tiles: words });
  }
  function onKey(e: React.KeyboardEvent) {
    if (checked !== null) return;
    if (e.key === "Backspace" && placed.length) {
      e.preventDefault();
      setPlaced((p) => p.slice(0, -1));
    } else if (e.key === "Enter" && full && !(e.target instanceof HTMLButtonElement)) check();
  }
  const overZone = (pt: { x: number; y: number }) => {
    const r = zone.current?.getBoundingClientRect();
    if (!r) return false;
    const x = pt.x - window.scrollX;
    const y = pt.y - window.scrollY;
    return x >= r.left && x <= r.right && y >= r.top - 24 && y <= r.bottom + 24;
  };

  const state = (placedTile: boolean): "pool" | "placed" | "right" | "wrong" => (checked === true ? "right" : checked === false && placedTile ? "wrong" : placedTile ? "placed" : "pool");
  return (
    <Box component={motion.div} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }} onKeyDown={onKey}>
      <Eyebrow color="text.secondary">Tap or drag the tiles into order</Eyebrow>
      <LayoutGroup id={item.id}>
        <Box
          ref={zone}
          component={motion.div}
          {...(checked === false ? { animate: shake } : {})}
          role="list"
          aria-label="Your sentence"
          sx={{
            mt: 2,
            minHeight: { xs: 128, md: 104 },
            p: { xs: 1.5, md: 2 },
            borderRadius: "20px",
            border: "1.5px dashed",
            borderColor: checked === true ? "sage.main" : checked === false ? "primary.main" : "divider",
            bgcolor: checked === true ? "sage.soft" : "surfaceContainer",
            display: "flex",
            flexWrap: "wrap",
            alignContent: "flex-start",
            gap: 1,
            transition: "background-color 300ms, border-color 300ms",
          }}
        >
          {placed.length === 0 && (
            <Typography className="serif" color="text.disabled" sx={{ fontSize: 20, alignSelf: "center", px: 1 }}>
              Your sentence builds here…
            </Typography>
          )}
          {placed.map((i, k) => (
            <Box
              key={i}
              component={motion.button}
              type="button"
              layoutId={`t-${i}`}
              transition={{ type: "spring", stiffness: 520, damping: 34 }}
              onClick={() => unplace(i)}
              aria-label={`${item.tiles[i]}, position ${k + 1}. Remove`}
              role="listitem"
              sx={tileSx(state(true))}
            >
              {item.tiles[i]}
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2.5, minHeight: 56 }} role="group" aria-label="Word tiles">
          {pool.map((i) => (
            <Box
              key={i}
              component={motion.button}
              type="button"
              layoutId={`t-${i}`}
              transition={{ type: "spring", stiffness: 520, damping: 34 }}
              drag={checked === null}
              dragSnapToOrigin
              whileDrag={{ scale: 1.08, zIndex: 5, boxShadow: "0 20px 30px -12px rgba(60,35,15,.45)" }}
              whileTap={{ scale: 0.95 }}
              onDragEnd={(_: unknown, info: { point: { x: number; y: number } }) => overZone(info.point) && place(i)}
              onClick={() => place(i)}
              aria-label={`Add ${item.tiles[i]}`}
              sx={tileSx("pool")}
            >
              {item.tiles[i]}
            </Box>
          ))}
        </Box>
      </LayoutGroup>

      {hint && checked === null && (
        <Typography component={motion.p} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="serif" sx={{ mt: 2, fontSize: 19, color: "primary.main" }}>
          Hint: {item.hint}
        </Typography>
      )}

      <AnimatePresence mode="wait">
        {checked === null ? (
          <Stack key="actions" direction="row" sx={{ mt: 3, gap: 1, flexWrap: "wrap" }}>
            <Button variant="contained" size="large" onClick={check} disabled={!full} sx={{ flex: { xs: 1, sm: "none" } }}>
              Check
            </Button>
            <Button variant="outlined" size="large" startIcon={<LightbulbOutlined />} onClick={() => setHint(true)} disabled={hint}>
              Hint
            </Button>
            <Button size="large" startIcon={<BackspaceOutlined />} onClick={() => setPlaced((p) => p.slice(0, -1))} disabled={!placed.length} aria-label="Undo last tile">
              Undo
            </Button>
          </Stack>
        ) : (
          <Box key="verdict" component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} sx={{ mt: 3 }}>
            <Box sx={{ borderLeft: "3px solid", borderColor: checked ? "sage.main" : "primary.main", pl: { xs: 2, md: 2.5 }, py: 0.5 }}>
              <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
                {checked && <CheckCircleRounded sx={{ color: "sage.main" }} />}
                <Typography sx={{ fontWeight: 800, color: checked ? "sage.main" : "primary.main" }}>{checked ? "Perfect order!" : "Not quite. The right order:"}</Typography>
              </Stack>
              {!checked && (
                <Typography className="serif" sx={{ fontSize: { xs: 21, md: 24 }, mt: 1, lineHeight: 1.3 }}>
                  “{item.answer}”
                </Typography>
              )}
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {item.hint}
              </Typography>
            </Box>
            <Button ref={nextRef} variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={onNext} sx={{ mt: 3, width: { xs: "100%", sm: "auto" } }}>
              {last ? "See results" : "Next sentence"}
            </Button>
          </Box>
        )}
      </AnimatePresence>
      <Typography variant="caption" color="text.disabled" sx={{ display: { xs: "none", md: "block" }, mt: 2 }}>
        Keyboard: Tab to a tile and press Enter to place it · Backspace removes the last tile · Enter checks
      </Typography>
    </Box>
  );
}

export default function SentenceOrder() {
  const g = useRound<OrderItem>("order");
  if (g.phase === "start")
    return (
      <StartCard
        title="Sentence"
        accent="Order"
        how={["The words of a sentence are shuffled.", "Tap (or drag) the tiles into the right order. Tap a placed tile to send it back.", "Stuck? Use the hint. Then check."]}
        timed={g.timed}
        setTimed={g.setTimed}
        onStart={g.start}
        loading={g.loading}
        error={g.error}
        onRetry={g.start}
      />
    );
  if (g.phase === "end")
    return <RoundEnd game="order" result={g.result} local={{ score: 0, correct: g.records.filter((r) => r.correct).length, total: g.records.length }} error={g.saveError} onAgain={g.start} onAi={g.moreAi} aiBusy={g.aiBusy} aiError={g.aiError} />;
  const item = g.item;
  if (!item) return null;
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <GameBar title="Sentence Order" index={g.index} total={g.items.length} results={g.records.map((r) => r.correct)} timed={g.timed} seconds={g.seconds} limit={g.items.length * SECONDS_PER_ITEM} ai={g.ai} />
      <Round key={item.id} item={item} last={g.index + 1 >= g.items.length} onAnswer={(r) => g.record({ id: item.id, ...r })} onNext={() => g.next()} />
    </Box>
  );
}
