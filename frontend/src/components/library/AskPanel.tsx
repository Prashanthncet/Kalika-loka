"use client";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import { motion } from "motion/react";
import { ErrorRetry, Eyebrow, Thinking } from "@/components/ui";
import { useStream } from "@/lib/stream";
import type { AskResult, Source } from "./types";

type Turn = { q: string; a?: AskResult; error?: string };

const STARTERS = ["What is the main idea?", "Explain the hardest part simply.", "What are the important facts or numbers?"];

/** "[1]", "[1, 3]", "[2-3]" -> clickable markers. Text outside markers stays plain. */
function Cited({ text, sources, onCite }: { text: string; sources: Source[]; onCite: (s: Source) => void }) {
  const parts = text.split(/(\[(?:sources?\s*)?\d+(?:\s*[-–,]\s*\d+)*\])/gi);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[(?:sources?\s*)?(\d+(?:\s*[-–,]\s*\d+)*)\]$/i);
        if (!m) return <span key={i}>{p}</span>;
        const nums = m[1].split(/\s*[-–,]\s*/).map(Number);
        return (
          <span key={i}>
            {nums.map((n) => {
              const s = sources.find((x) => x.n === n);
              return (
                <ButtonBase
                  key={n}
                  onClick={() => s && onCite(s)}
                  disabled={!s}
                  aria-label={`Source ${n}`}
                  sx={{ mx: 0.25, px: 0.75, minWidth: 22, height: 22, borderRadius: 100, fontSize: 12, fontWeight: 750, verticalAlign: "1px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}
                >
                  {n}
                </ButtonBase>
              );
            })}
          </span>
        );
      })}
    </>
  );
}

function SourceCards({ a, onJump }: { a: AskResult; onJump: (s: Source) => void }) {
  const cited = a.sources.filter((s) => a.cited.includes(s.n));
  const shown = cited.length ? cited : a.sources.slice(0, 3);
  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="overline" color="text.secondary">
        {cited.length ? "Sources used" : "Closest passages searched"}
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1, mt: 0.5 }}>
        {shown.map((s) => (
          <ButtonBase
            key={s.n}
            onClick={() => onJump(s)}
            sx={{ display: "block", textAlign: "left", p: 1.5, borderRadius: "14px", border: 1, borderColor: "divider", bgcolor: "background.paper", "&:hover": { borderColor: "primary.main" } }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5 }}>
              <Box sx={{ width: 22, height: 22, borderRadius: 100, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 750, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}>{s.n}</Box>
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                Show in text →
              </Typography>
            </Stack>
            <Typography className="serif" sx={{ fontSize: 15.5, lineHeight: 1.4, color: "text.secondary", display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              “{s.snippet}”
            </Typography>
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}

/** Cited Q&A over one document. Answers stream; source cards jump to the passage in the reader. */
export default function AskPanel({ docId, kannadaAvailable, ready, onJump }: { docId: string; kannadaAvailable: boolean; ready: boolean; onJump: (s: Source) => void }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [kn, setKn] = useState(false);
  const s = useStream<AskResult>();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns.length, s.streaming]);

  async function ask(question = q) {
    const text = question.trim();
    if (text.length < 2 || s.streaming) return;
    setQ("");
    setTurns((t) => [...t, { q: text }]);
    const a = await s.start("/library/ask", { question: text, docId, kannada: kn });
    setTurns((t) => t.map((x, i) => (i === t.length - 1 ? (a ? { ...x, a } : { ...x, error: "failed" }) : x)));
  }

  const last = turns.length - 1;

  return (
    <Box sx={{ maxWidth: 820, mx: "auto" }}>
      {!ready && (
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          This document is still being prepared for questions. You can read it meanwhile.
        </Typography>
      )}
      {turns.length === 0 && (
        <Box sx={{ textAlign: "center", py: { xs: 3, md: 5 } }}>
          <Eyebrow>Ask your document</Eyebrow>
          <Typography variant="h3" component="h2" sx={{ mt: 1 }}>
            Answers <em>with sources</em>
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 520, mx: "auto" }}>
            The tutor answers only from this document and numbers each source, so you can check it. If the answer isn&apos;t in the text, it will say so.
          </Typography>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", justifyContent: "center", mt: 2.5 }}>
            {STARTERS.map((x) => (
              <Button key={x} variant="outlined" disabled={!ready} onClick={() => ask(x)} sx={{ minHeight: 44 }}>
                {x}
              </Button>
            ))}
          </Stack>
        </Box>
      )}

      <Stack spacing={3}>
        {turns.map((t, i) => {
          const live = i === last && s.streaming;
          const a = t.a ?? (i === last ? (s.data ?? (s.text ? { text: s.text, sources: [], cited: [] } : null)) : null);
          return (
            <Box key={i} component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <Typography sx={{ bgcolor: "ink", color: "background.default", px: 2, py: 1.25, borderRadius: "18px 18px 4px 18px", maxWidth: "85%", overflowWrap: "anywhere" }}>{t.q}</Typography>
              </Box>
              <Box sx={{ mt: 1.5, p: { xs: 2, sm: 2.5 }, borderRadius: "4px 20px 20px 20px", border: 1, borderColor: "divider", bgcolor: "paperRaised" }} aria-live={live ? "polite" : undefined}>
                {live && !s.text && <Thinking label="Searching your document" note="Finding passages, then writing. About 20–40 s on this computer." />}
                {a?.text && (
                  <Typography component="div" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 16, "& .kn, &": { overflowWrap: "anywhere" } }}>
                    <Cited text={a.text} sources={a.sources} onCite={onJump} />
                  </Typography>
                )}
                {t.a && t.a.sources.length > 0 && <SourceCards a={t.a} onJump={onJump} />}
                {i === last && s.error && !s.streaming && <ErrorRetry error={s.error} onRetry={() => { setTurns((x) => x.slice(0, -1)); void ask(t.q); }} />}
              </Box>
            </Box>
          );
        })}
      </Stack>
      <div ref={end} />

      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
        sx={{ mt: 3, position: "sticky", bottom: { xs: "calc(84px + env(safe-area-inset-bottom))", md: 16 }, zIndex: 2, p: 1.25, borderRadius: "22px", border: 1, borderColor: "divider", bgcolor: "background.paper", boxShadow: "0 18px 40px -24px rgba(40,22,10,.45)" }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-end" }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            variant="standard"
            placeholder={ready ? "Ask a question about this document…" : "Preparing the document…"}
            value={q}
            disabled={!ready}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void ask();
              }
            }}
            slotProps={{ input: { disableUnderline: true, sx: { px: 1, py: 0.75, fontSize: 16 } }, htmlInput: { maxLength: 500, "aria-label": "Your question" } }}
          />
          <IconButton type="submit" disabled={!ready || s.streaming || q.trim().length < 2} aria-label="Ask" sx={{ bgcolor: "primary.main", color: "primary.contrastText", width: 44, height: 44, "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" } }}>
            <ArrowUpwardRounded />
          </IconButton>
        </Stack>
        {kannadaAvailable && (
          <FormControlLabel sx={{ ml: 0.5, mt: 0.25 }} control={<Switch size="small" checked={kn} onChange={(e) => setKn(e.target.checked)} />} label={<Typography variant="body2">Also explain in Kannada</Typography>} />
        )}
      </Box>
    </Box>
  );
}
