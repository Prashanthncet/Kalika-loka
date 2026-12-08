"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ListenButton from "@/components/ListenButton";
import { Confetti } from "@/components/motion";
import { EmptyState, ErrorRetry, Eyebrow, LoadingBlock } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

export type Card = { id: string; word: string; meaning: string; kannada: string; example: string; mastery?: number; reps?: number };
type Due = { count: number; items: Card[] };
type Grade = { q: 0 | 3 | 4 | 5; key: string; label: string; hint: string };
const GRADES: Grade[] = [
  { q: 0, key: "1", label: "Forgot", hint: "again tomorrow" },
  { q: 3, key: "2", label: "Hard", hint: "soon" },
  { q: 4, key: "3", label: "Good", hint: "later" },
  { q: 5, key: "4", label: "Easy", hint: "much later" },
];
const days = (n: number) => (n <= 1 ? "tomorrow" : `in ${n} days`);

function Face({ children, back }: { children: React.ReactNode; back?: boolean }) {
  return (
    <Box sx={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: back ? "rotateY(180deg)" : "none", borderRadius: "26px", border: "1px solid", borderColor: "divider", bgcolor: back ? "surfaceContainerLow" : "paperRaised", boxShadow: "0 40px 80px -50px rgba(60,35,15,.55)", p: { xs: 3, md: 4.5 }, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {children}
    </Box>
  );
}

/** Flashcard review: deck view, 3D flip, Space to flip, 1–4 to grade. */
export default function ReviewDeck({ onChange }: { onChange?: () => void }) {
  const due = useApi<Due>("/vocabulary/due");
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [last, setLast] = useState<{ word: string; when: string } | null>(null);
  const [reviewed, setReviewed] = useState(0);
  const [batchDone, setBatchDone] = useState(0);
  const [fire, setFire] = useState(0);
  const items = due.data?.items ?? [];
  const card = items[i];
  const left = Math.max(0, (due.data?.count ?? 0) - batchDone);

  const grade = useCallback(
    async (q: Grade["q"]) => {
      if (!card || !flipped || busy) return;
      setBusy(true);
      setErr(null);
      try {
        const r = await api<{ intervalDays: number }>(`/vocabulary/${card.id}/review`, { method: "POST", json: { quality: q } });
        setLast({ word: card.word, when: days(r.intervalDays) });
        setReviewed((n) => n + 1);
        setFlipped(false);
        onChange?.();
        if (i + 1 >= items.length) {
          setFire((f) => f + 1);
          await due.reload();
          setI(0);
          setBatchDone(0);
        } else {
          setI(i + 1);
          setBatchDone((n) => n + 1);
        }
      } catch (e) {
        setErr(e as ApiError);
      } finally {
        setBusy(false);
      }
    },
    [card, flipped, busy, i, items.length, due, onChange],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === " " || e.code === "Space") {
        if (t?.tagName === "BUTTON" && t.getAttribute("data-flip") !== "1") return; // let Space press focused buttons
        e.preventDefault();
        setFlipped((f) => !f);
      } else {
        const g = GRADES.find((x) => x.key === e.key);
        if (g) void grade(g.q);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [grade]);

  if (due.loading && !due.data) return <LoadingBlock rows={2} />;
  if (due.error) return <ErrorRetry error={due.error} onRetry={due.reload} />;
  if (!card)
    return (
      <>
        <Confetti fire={fire} />
        <EmptyState title={reviewed ? "Deck clear. Well done." : "Nothing due right now."} text={reviewed ? `You reviewed ${reviewed} ${reviewed === 1 ? "card" : "cards"}. They will come back when you are about to forget them.` : "Save words from the Daily 5 or your lessons; each one comes back here at the right time."} />
      </>
    );

  return (
    <Box sx={{ maxWidth: 620, mx: "auto" }}>
      <Confetti fire={fire} />
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 2 }}>
        <Box>
          <Typography component="span" sx={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>
            {left}
          </Typography>
          <Typography component="span" className="serif" sx={{ fontSize: 19, color: "text.secondary", ml: 1 }}>
            due now
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
          card {i + 1} of {items.length}
        </Typography>
      </Stack>

      {/* the deck: two cards peeking behind the current one */}
      <Box sx={{ position: "relative", height: { xs: 360, md: 380 }, perspective: "1400px" }}>
        {[2, 1].map((d) =>
          items.length - i > d ? (
            <Box key={d} aria-hidden sx={{ position: "absolute", inset: 0, transform: `translateY(${d * 10}px) scale(${1 - d * 0.04})`, borderRadius: "26px", border: "1px solid", borderColor: "divider", bgcolor: "surfaceContainer", opacity: 1 - d * 0.25 }} />
          ) : null,
        )}
        <AnimatePresence mode="popLayout">
          <Box key={card.id} component={motion.div} initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: -120, rotate: -6 }} transition={{ type: "spring", stiffness: 320, damping: 30 }} sx={{ position: "absolute", inset: 0 }}>
            <Box
              component={motion.div}
              role="button"
              tabIndex={0}
              data-flip="1"
              aria-label={flipped ? `Flashcard back: ${card.meaning}. Press Space to flip back` : `Flashcard: ${card.word}. Press Space to show the meaning`}
              aria-pressed={flipped}
              onClick={() => setFlipped((f) => !f)}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 26 }}
              sx={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", cursor: "pointer", borderRadius: "26px", "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 4 } }}
            >
              <Face>
                <Eyebrow color="text.secondary">Do you know this word?</Eyebrow>
                <Box sx={{ flex: 1, display: "grid", placeItems: "center", textAlign: "center" }}>
                  <Typography sx={{ fontSize: { xs: 44, md: 58 }, fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1.05, overflowWrap: "anywhere" }}>{card.word}</Typography>
                </Box>
                <Typography className="serif" sx={{ textAlign: "center", color: "text.secondary", fontSize: 18 }}>
                  tap or press Space to flip
                </Typography>
              </Face>
              <Face back>
                <Typography sx={{ fontSize: { xs: 28, md: 32 }, fontWeight: 800, letterSpacing: "-0.04em" }}>{card.word}</Typography>
                <Typography sx={{ fontSize: { xs: 19, md: 21 }, mt: 1.5, lineHeight: 1.4 }}>{card.meaning || "No meaning saved yet."}</Typography>
                {card.kannada && (
                  <Typography className="kn" lang="kn" sx={{ fontSize: 20, mt: 1, color: "primary.main" }}>
                    {card.kannada}
                  </Typography>
                )}
                {card.example && (
                  <Typography className="serif" sx={{ fontSize: 19, mt: 2, color: "text.secondary", lineHeight: 1.35 }}>
                    “{card.example}”
                  </Typography>
                )}
              </Face>
            </Box>
          </Box>
        </AnimatePresence>
        {/* listen sits above the card so it does not flip it */}
        <Box sx={{ position: "absolute", top: 14, right: 14, zIndex: 2 }} onClick={(e) => e.stopPropagation()}>
          <ListenButton text={flipped && card.example ? `${card.word}. ${card.example}` : card.word} compact label={`Listen: ${card.word}`} />
        </Box>
      </Box>

      {err && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={err} />
        </Box>
      )}
      <Box sx={{ mt: 3, minHeight: 112 }}>
        {flipped ? (
          <Box component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1 }} role="group" aria-label="How well did you know it?">
            {GRADES.map((g) => (
              <Button key={g.q} variant={g.q === 4 ? "contained" : "outlined"} color={g.q === 0 ? "error" : "primary"} onClick={() => grade(g.q)} disabled={busy} aria-keyshortcuts={g.key} sx={{ flexDirection: "column", minHeight: 64, px: 0.5, borderRadius: "16px", lineHeight: 1.2 }}>
                <span>{g.label}</span>
                <Typography component="span" variant="caption" sx={{ opacity: 0.7, fontWeight: 500 }}>
                  {g.key}
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                    {" "}
                    · {g.hint}
                  </Box>
                </Typography>
              </Button>
            ))}
          </Box>
        ) : (
          <Button variant="contained" size="large" fullWidth onClick={() => setFlipped(true)} aria-keyshortcuts="Space">
            Show the meaning
          </Button>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "center", mt: 1.5 }} aria-live="polite">
          {last ? `“${last.word}” comes back ${last.when}.` : "Keys: Space flips · 1 Forgot · 2 Hard · 3 Good · 4 Easy"}
        </Typography>
      </Box>
    </Box>
  );
}
