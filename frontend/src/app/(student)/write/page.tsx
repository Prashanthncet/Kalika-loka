"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Thumbs } from "@/components/Correction";
import { ErrorRetry, PageHeader, Spinner } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";

const KINDS = ["paragraph", "email", "self_introduction", "resume_summary", "answer"] as const;
const CATS = ["grammar", "clarity", "vocabulary", "tone", "organization"] as const;
type Note = { original: string; suggestion: string; why: string };
type Result = { summary: string; improved_text: string; meaning_preserved: boolean } & Record<(typeof CATS)[number], Note[]>;

export default function Page() {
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

  return (
    <>
      <title>Writing coach · English Tutor</title>
      <PageHeader title="Writing coach" subtitle="Feedback on grammar, clarity, vocabulary, tone and organisation. Your meaning stays yours." />
      <Stack spacing={2} sx={{ maxWidth: 820 }}>
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }} role="radiogroup" aria-label="Text type">
          {KINDS.map((k) => (
            <Chip key={k} label={label(k)} onClick={() => setKind(k)} color={kind === k ? "primary" : "default"} variant={kind === k ? "filled" : "outlined"} role="radio" aria-checked={kind === k} sx={{ minHeight: 40 }} />
          ))}
        </Stack>
        <TextField label="Your text" value={text} onChange={(e) => setText(e.target.value)} multiline minRows={6} maxRows={16} helperText={`${text.length}/3000 · at least 10 characters`} slotProps={{ htmlInput: { maxLength: 3000 } }} />
        <Button variant="contained" size="large" onClick={go} disabled={busy || text.trim().length < 10} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
          Get feedback
        </Button>
        {busy && <Spinner label="Reading your text…" />}
        {error && <ErrorRetry error={error} onRetry={go} />}
        {out && (
          <Stack spacing={2}>
            <Card sx={{ p: 2.5, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}>
              <Typography>{out.result.summary}</Typography>
            </Card>
            {CATS.map((c) =>
              out.result[c].length ? (
                <Card key={c} sx={{ p: 2.5 }}>
                  <Typography variant="h5" component="h2" gutterBottom>{label(c)}</Typography>
                  <Stack spacing={1.5}>
                    {out.result[c].map((n, i) => (
                      <Box key={i}>
                        {n.original && <Typography variant="body2" sx={{ textDecoration: "line-through" }}>{n.original}</Typography>}
                        {n.suggestion && <Typography sx={{ fontWeight: 600 }}>{n.suggestion}</Typography>}
                        <Typography variant="body2" color="text.secondary">{n.why}</Typography>
                      </Box>
                    ))}
                  </Stack>
                </Card>
              ) : null,
            )}
            {out.result.improved_text && (
              <Card sx={{ p: 2.5 }}>
                <Typography variant="h5" component="h2" gutterBottom>Improved version</Typography>
                <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{out.result.improved_text}</Typography>
                {!out.result.meaning_preserved && <Typography color="warning.main" variant="body2">Check that this still says what you meant.</Typography>}
              </Card>
            )}
            {out.grammarEngine === "unavailable" && <Typography variant="caption" color="text.secondary">The grammar checker was offline, so this feedback comes from the tutor only.</Typography>}
            <Thumbs kind="writing" refId={out.id} />
          </Stack>
        )}
      </Stack>
    </>
  );
}
