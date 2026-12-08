"use client";
import { useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Thumbs } from "@/components/Correction";
import { ErrorRetry, Eyebrow, Panel, Thinking } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { EditorialNote, WritingSurface, type Note } from "./Surface";

const KINDS = ["paragraph", "email", "self_introduction", "resume_summary", "answer"] as const;
const CATS = ["grammar", "clarity", "vocabulary", "tone", "organization"] as const;
type Result = { summary: string; improved_text: string; meaning_preserved: boolean } & Record<(typeof CATS)[number], Note[]>;

/** One-shot feedback (the original writing check): five lenses, editorial notes, an improved version. */
export default function FeedbackMode() {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("paragraph");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [out, setOut] = useState<{ id: string; grammarEngine: string; result: Result } | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    setOut(null);
    try {
      setOut(await api("/writing/feedback", { method: "POST", json: { kind, text } }));
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }
  const total = out ? CATS.reduce((n, c) => n + out.result[c].length, 0) : 0;

  return (
    <Grid container spacing={{ xs: 3, md: 4 }}>
      <Grid size={{ xs: 12, md: out || busy ? 6 : 8 }}>
        <Stack spacing={2}>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }} role="radiogroup" aria-label="Text type">
            {KINDS.map((k) => (
              <Chip key={k} label={label(k)} onClick={() => setKind(k)} color={kind === k ? "primary" : "default"} variant={kind === k ? "filled" : "outlined"} role="radio" aria-checked={kind === k} sx={{ minHeight: 40 }} />
            ))}
          </Stack>
          <WritingSurface value={text} onChange={setText} placeholder="Paste or write a paragraph, an email, an answer…" minRows={11} />
          <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Button variant="contained" size="large" onClick={go} disabled={busy || text.trim().length < 10} sx={{ width: { xs: "100%", sm: "auto" } }}>
              Get feedback
            </Button>
            <Typography variant="body2" color="text.secondary">
              Your meaning stays yours: notes, not a rewrite.
            </Typography>
          </Stack>
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, md: out || busy ? 6 : 4 }}>
        {!out && !busy && !error && (
          <Box sx={{ pt: { md: 7 } }}>
            <Eyebrow>Five lenses</Eyebrow>
            <Typography className="serif" sx={{ fontSize: 26, lineHeight: 1.2, mt: 1 }}>
              Grammar, clarity, vocabulary, tone and organisation.
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5 }}>
              Want help building a piece step by step instead? Switch to <b>Coach</b>.
            </Typography>
          </Box>
        )}
        {busy && (
          <Box sx={{ pt: { md: 7 } }}>
            <Thinking label="Reading your text" note="The tutor runs on this computer; feedback takes about half a minute." />
          </Box>
        )}
        {error && <ErrorRetry error={error} onRetry={go} />}
        {out && (
          <Stack spacing={2.5} component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <Panel tone="accent" pad={2.5}>
              <Eyebrow color="inherit">Editor&apos;s summary</Eyebrow>
              <Typography sx={{ mt: 0.75, fontSize: 17 }}>{out.result.summary}</Typography>
            </Panel>
            {total > 0 && (
              <Panel pad={2.5}>
                <Eyebrow>{total} editorial {total === 1 ? "note" : "notes"}</Eyebrow>
                <Box sx={{ mt: 1 }}>
                  {CATS.flatMap((c) => out.result[c].map((n, i) => <EditorialNote key={`${c}${i}`} note={n} label={label(c)} />))}
                </Box>
              </Panel>
            )}
            {out.result.improved_text && (
              <Panel tone="sand" pad={2.5}>
                <Eyebrow>A cleaner version</Eyebrow>
                <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", mt: 1, lineHeight: 1.7 }}>{out.result.improved_text}</Typography>
                {!out.result.meaning_preserved && (
                  <Typography color="warning.main" variant="body2" sx={{ mt: 1 }}>
                    Check that this still says what you meant.
                  </Typography>
                )}
              </Panel>
            )}
            {out.grammarEngine === "unavailable" && (
              <Typography variant="caption" color="text.secondary">
                The grammar checker was offline, so this feedback comes from the tutor only.
              </Typography>
            )}
            <Thumbs kind="writing" refId={out.id} />
          </Stack>
        )}
      </Grid>
    </Grid>
  );
}
