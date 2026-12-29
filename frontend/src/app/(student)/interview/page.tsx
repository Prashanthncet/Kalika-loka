"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import RadioButtonUncheckedOutlined from "@mui/icons-material/RadioButtonUncheckedOutlined";
import { Thumbs } from "@/components/Correction";
import ListenButton from "@/components/ListenButton";
import Recorder from "@/components/Recorder";
import { Empty, ErrorRetry, LoadingBlock, PageHeader, Spinner } from "@/components/ui";
import { cheer, useMascotMood } from "@/lib/mascot";
import { api, ApiError, label, useApi } from "@/lib/client";

type Q = { id: string; category: string; question: string; tip: string; starter: string };
type Fb = {
  summary: string;
  checklist: { criterion: string; met: boolean; tip: string }[];
  corrected_answer: string;
  stronger_answer: string;
  issues: { category: string; span: string; replacement: string; explanation_simple: string; example: string }[];
  encouragement: string;
};
type Scenario = { id: string; title: string; level: string; description: string; category?: string };

function Practice({ q, consent, onBack }: { q: Q; consent: boolean; onBack: () => void }) {
  const [answer, setAnswer] = useState("");
  const [fb, setFb] = useState<Fb | null>(null);
  const [busy, setBusy] = useState(false);
  useMascotMood(busy ? "thinking" : null);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    setFb(null);
    try {
      setFb(await api<Fb>("/interview/feedback", { method: "POST", json: { question: q.question, answer } }));
      cheer();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 820 }}>
      <Button onClick={onBack} sx={{ alignSelf: "flex-start" }}>← All questions</Button>
      <Card sx={{ p: 2.5 }}>
        <Stack spacing={1.5}>
          <Chip size="small" label={q.category} sx={{ alignSelf: "flex-start" }} />
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Typography variant="h3" component="h2" sx={{ flex: 1 }}>{q.question}</Typography>
            <ListenButton text={q.question} compact label="Listen to the question" />
          </Stack>
          <Typography color="text.secondary"><b>Tip:</b> {q.tip}</Typography>
          <Typography variant="body2" sx={{ p: 1.5, borderRadius: 3, bgcolor: "tertiaryContainer.main", color: "tertiaryContainer.contrastText" }}>
            <b>Start like this:</b> {q.starter}
          </Typography>
        </Stack>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack spacing={1.5}>
          <Typography variant="h5" component="h3">Your answer</Typography>
          <Recorder audioConsent={consent} label="Speak your answer" onTranscript={(t) => setAnswer(t)} />
          <TextField label="Speak it, or type it (you can edit before sending)" value={answer} onChange={(e) => setAnswer(e.target.value)} multiline minRows={4} maxRows={10} slotProps={{ htmlInput: { maxLength: 1500 } }} helperText={`${answer.length}/1500`} />
          <Button variant="contained" size="large" onClick={submit} disabled={busy || answer.trim().length < 3} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
            Get feedback
          </Button>
          {busy && <Spinner label="Your coach is reading your answer…" />}
          {error && <ErrorRetry error={error} onRetry={submit} />}
        </Stack>
      </Card>

      {fb && (
        <Stack spacing={2}>
          <Card sx={{ p: 2.5, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}>
            <Typography variant="h5" component="h3" gutterBottom>Coach feedback</Typography>
            <Typography sx={{ mb: 1.5 }}>{fb.summary}</Typography>
            <Stack spacing={1} component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
              {fb.checklist.map((c, i) => (
                <Stack key={i} component="li" direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                  {c.met ? <CheckCircleOutlined color="success" aria-label="Done well" /> : <RadioButtonUncheckedOutlined aria-label="Needs work" />}
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{c.criterion}</Typography>
                    {!c.met && c.tip && <Typography variant="body2">{c.tip}</Typography>}
                  </Box>
                </Stack>
              ))}
            </Stack>
            <Typography variant="caption" sx={{ display: "block", mt: 1.5 }}>A practice checklist, not an interview score.</Typography>
          </Card>

          {fb.corrected_answer && (
            <Card sx={{ p: 2.5 }}>
              <Typography variant="overline" color="text.secondary">Your answer, corrected</Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Typography sx={{ flex: 1 }}>{fb.corrected_answer}</Typography>
                <ListenButton text={fb.corrected_answer.slice(0, 300)} compact label="Listen to the corrected answer" />
              </Stack>
              {fb.issues.map((i, k) => (
                <Typography key={k} variant="body2" sx={{ mt: 1 }}>
                  <Chip size="small" label={label(i.category)} sx={{ mr: 1 }} />
                  {i.span && <>{i.span} → <b>{i.replacement}</b>. </>}
                  {i.explanation_simple}
                </Typography>
              ))}
            </Card>
          )}

          {fb.stronger_answer && (
            <Card sx={{ p: 2.5 }}>
              <Typography variant="overline" color="text.secondary">A stronger answer (fill in the [brackets] with your own facts)</Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Typography sx={{ flex: 1 }}>{fb.stronger_answer}</Typography>
                <ListenButton text={fb.stronger_answer.slice(0, 300)} compact label="Listen to the stronger answer" />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Read it aloud, then say it again in your own words.</Typography>
            </Card>
          )}
          {fb.encouragement && <Typography color="primary">{fb.encouragement}</Typography>}
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Button variant="tonal" onClick={() => setFb(null)}>Try again</Button>
            <Thumbs kind="speaking" />
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}

export default function Page() {
  const qs = useApi<{ questions: Q[] }>("/interview/questions");
  const scenarios = useApi<{ scenarios: Scenario[] }>("/speaking/scenarios");
  const me = useApi<{ audioConsent: boolean }>("/me");
  const [cat, setCat] = useState<string>("All");
  const linked = useSearchParams().get("q"); // /interview?q=<id> from the dashboard
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const active = picked === undefined ? linked : picked;
  const setActive = setPicked;

  const questions = qs.data?.questions ?? [];
  const current = questions.find((q) => q.id === active);
  const cats = ["All", ...Array.from(new Set(questions.map((q) => q.category)))];
  const mocks = scenarios.data?.scenarios.filter((s) => s.category === "interview") ?? [];

  if (current && me.data)
    return (
      <>
        <title>Interview prep · Akshara Loka</title>
        <Practice key={current.id} q={current} consent={me.data.audioConsent} onBack={() => setActive(null)} />
      </>
    );

  return (
    <>
      <title>Interview prep · Akshara Loka</title>
      <PageHeader title="Interview prep" subtitle="Practise real questions out loud. Get a checklist, a corrected answer and a stronger one." />
      {(qs.loading || me.loading) && <LoadingBlock rows={4} />}
      {qs.error && <ErrorRetry error={qs.error} onRetry={qs.reload} />}

      {mocks.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" component="h2" sx={{ mb: 1.5 }}>Full mock interviews</Typography>
          <Grid container spacing={2}>
            {mocks.map((s) => (
              <Grid key={s.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <Card sx={{ height: "100%" }}>
                  <CardActionArea component={Link} href={`/speak?scenario=${s.id}`} sx={{ p: 2.5, height: "100%" }}>
                    <Stack spacing={1}>
                      <Chip size="small" label={label(s.level)} sx={{ alignSelf: "flex-start" }} />
                      <Typography variant="h5" component="h3">{s.title}</Typography>
                      <Typography variant="body2" color="text.secondary">{s.description}</Typography>
                    </Stack>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      <Typography variant="h4" component="h2" sx={{ mb: 1.5 }}>Practise one question</Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2, flexWrap: "wrap" }} role="group" aria-label="Question type">
        {cats.map((c) => (
          <Chip key={c} label={c} color={cat === c ? "primary" : "default"} variant={cat === c ? "filled" : "outlined"} onClick={() => setCat(c)} aria-pressed={cat === c} sx={{ minHeight: 44 }} />
        ))}
      </Stack>
      {questions.length === 0 && !qs.loading && <Empty>No questions yet.</Empty>}
      <Grid container spacing={2}>
        {questions.filter((q) => cat === "All" || q.category === cat).map((q) => (
          <Grid key={q.id} size={{ xs: 12, md: 6 }}>
            <Card sx={{ height: "100%" }}>
              <CardActionArea onClick={() => setActive(q.id)} sx={{ p: 2.5, height: "100%", minHeight: 96 }} disabled={!me.data}>
                <Stack spacing={0.75}>
                  <Chip size="small" label={q.category} sx={{ alignSelf: "flex-start" }} />
                  <Typography variant="h6" component="h3">{q.question}</Typography>
                  <Typography variant="body2" color="text.secondary">{q.tip}</Typography>
                </Stack>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </>
  );
}
