"use client";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Correction, { TutorResult } from "@/components/Correction";
import ListenButton from "@/components/ListenButton";
import Recorder from "@/components/Recorder";
import { ErrorRetry, LoadingBlock, PageHeader, Spinner } from "@/components/ui";
import { api, ApiError, label, useApi } from "@/lib/client";

type Scenario = { id: string; title: string; level: string; description: string };
type Turn = { role: "user" | "assistant"; text: string; feedback?: TutorResult; degraded?: boolean };
type Summary = { strengths: string[]; focus_areas: string[]; next_step: string };

function Session({ scenarioId, onExit, audioConsent }: { scenarioId: string; onExit: () => void; audioConsent: boolean }) {
  const [sid, setSid] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api<{ sessionId: string; scenario: { title: string }; opening: string }>("/speaking/sessions", { method: "POST", json: { scenarioId } })
      .then((s) => {
        setSid(s.sessionId);
        setTitle(s.scenario.title);
        setTurns([{ role: "assistant", text: s.opening }]);
      })
      .catch((e) => setError(e));
  }, [scenarioId]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy, summary]);

  async function send() {
    if (!sid || !text.trim()) return;
    const msg = text.trim();
    setBusy(true);
    setError(null);
    setTurns((t) => [...t, { role: "user", text: msg }]);
    setText("");
    try {
      const r = await api<{ degraded: boolean; result: TutorResult }>(`/speaking/sessions/${sid}/turn`, { method: "POST", json: { text: msg } });
      setTurns((t) => [...t, { role: "assistant", text: r.result.reply, feedback: r.result, degraded: r.degraded }]);
    } catch (e) {
      setError(e as ApiError);
      setText(msg);
      setTurns((t) => t.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!sid) return;
    setBusy(true);
    try {
      setSummary((await api<{ summary: Summary }>(`/speaking/sessions/${sid}/end`, { method: "POST" })).summary);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 820 }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Button onClick={onExit}>← Scenarios</Button>
        {!summary && (
          <Button variant="tonal" onClick={finish} disabled={busy || turns.length < 3}>
            Finish session
          </Button>
        )}
      </Stack>
      <Typography variant="h3" component="h2">{title}</Typography>
      <Stack spacing={2} aria-live="polite">
        {turns.map((t, i) =>
          t.role === "user" ? (
            <Box key={i} sx={{ alignSelf: "flex-end", maxWidth: "85%", px: 2, py: 1.25, borderRadius: "20px 20px 4px 20px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", overflowWrap: "anywhere" }}>
              {t.text}
            </Box>
          ) : (
            <Stack key={i} spacing={1.5}>
              {t.feedback && (t.feedback.issues.length > 0 || t.feedback.corrected) && <Correction r={{ ...t.feedback, reply: "" }} degraded={t.degraded} kind="speaking" />}
              <Card sx={{ p: 2, display: "flex", gap: 1, alignItems: "center", justifyContent: "space-between" }}>
                <Typography sx={{ fontWeight: 500 }}>{t.text}</Typography>
                <ListenButton text={t.text} compact label="Listen to this question" />
              </Card>
            </Stack>
          ),
        )}
        {busy && <Spinner label="Thinking…" />}
        {error && <ErrorRetry error={error} onRetry={text ? send : undefined} />}
        {summary && (
          <Card sx={{ p: 3, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}>
            <Stack spacing={1.5}>
              <Typography variant="h4" component="h3">Session summary</Typography>
              {summary.strengths.length > 0 && <Typography><b>Strengths:</b> {summary.strengths.join(" · ")}</Typography>}
              {summary.focus_areas.length > 0 && <Typography><b>Focus on:</b> {summary.focus_areas.join(" · ")}</Typography>}
              {summary.next_step && <Typography><b>Next:</b> {summary.next_step}</Typography>}
              <Button variant="contained" onClick={onExit} sx={{ alignSelf: "flex-start" }}>Back to scenarios</Button>
            </Stack>
          </Card>
        )}
        <div ref={end} />
      </Stack>

      {!summary && sid && (
        <Card sx={{ p: 2 }}>
          <Stack spacing={1.5}>
            <Recorder audioConsent={audioConsent} onTranscript={(t) => setText(t)} />
            <TextField
              label="Your answer (you can edit the transcript before sending)"
              value={text}
              onChange={(e) => setText(e.target.value)}
              multiline
              maxRows={5}
              slotProps={{ htmlInput: { maxLength: 800 } }}
            />
            <Button variant="contained" size="large" onClick={send} disabled={busy || !text.trim()}>
              Send answer
            </Button>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}

export default function Page() {
  const scenarios = useApi<{ scenarios: Scenario[] }>("/speaking/scenarios");
  const me = useApi<{ audioConsent: boolean }>("/me");
  const [active, setActive] = useState<string | null>(null);

  if (active && me.data) return (
    <>
      <title>Speaking practice · English Tutor</title>
      <Session scenarioId={active} onExit={() => setActive(null)} audioConsent={me.data.audioConsent} />
    </>
  );
  return (
    <>
      <title>Speaking practice · English Tutor</title>
      <PageHeader title="Speaking practice" subtitle="Pick a situation. Answer by voice or by typing, one question at a time." />
      {(scenarios.loading || me.loading) && <LoadingBlock rows={4} />}
      {scenarios.error && <ErrorRetry error={scenarios.error} onRetry={scenarios.reload} />}
      <Grid container spacing={2}>
        {scenarios.data?.scenarios.map((s) => (
          <Grid key={s.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card sx={{ height: "100%" }}>
              <CardActionArea onClick={() => setActive(s.id)} sx={{ p: 2.5, height: "100%" }} disabled={!me.data}>
                <Stack spacing={1}>
                  <Chip size="small" label={label(s.level)} sx={{ alignSelf: "flex-start" }} />
                  <Typography variant="h5" component="h2">{s.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{s.description}</Typography>
                </Stack>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </>
  );
}
