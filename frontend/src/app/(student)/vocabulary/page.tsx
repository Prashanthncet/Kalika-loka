"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import ListenButton from "@/components/ListenButton";
import { Empty, ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Word = { id: string; word: string; meaning: string; kannada: string; example: string; mastery?: number };
type Daily = { words: Omit<Word, "id">[] };

function Review({ onDone }: { onDone: () => void }) {
  const due = useApi<{ items: Word[] }>("/vocabulary/due");
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  if (due.loading) return <LoadingBlock rows={1} />;
  if (due.error) return <ErrorRetry error={due.error} onRetry={due.reload} />;
  const items = due.data?.items ?? [];
  const w = items[i];
  if (!w) return <Empty>Nothing due right now. Come back later!</Empty>;
  async function rate(q: 0 | 3 | 4 | 5) {
    try {
      await api(`/vocabulary/${w.id}/review`, { method: "POST", json: { quality: q } });
      setShow(false);
      if (i + 1 >= items.length) { setI(0); onDone(); due.reload(); } else setI(i + 1);
    } catch (e) {
      setErr(e as ApiError);
    }
  }
  return (
    <Card sx={{ p: { xs: 2.5, sm: 4 }, maxWidth: 560 }}>
      <Stack spacing={2.5}>
        <Typography variant="overline" color="text.secondary">{i + 1} of {items.length}</Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography variant="h2" component="p">{w.word}</Typography>
          <ListenButton text={w.word} compact label={`Listen: ${w.word}`} />
        </Stack>
        {!show ? (
          <Button variant="contained" size="large" onClick={() => setShow(true)}>Show meaning</Button>
        ) : (
          <>
            <Typography variant="h5" component="p">{w.meaning}</Typography>
            {w.kannada && <Typography lang="kn">{w.kannada}</Typography>}
            {w.example && <Typography color="text.secondary">“{w.example}”</Typography>}
            {err && <ErrorRetry error={err} />}
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
              <Button color="error" variant="outlined" onClick={() => rate(0)}>Forgot</Button>
              <Button variant="outlined" onClick={() => rate(3)}>Hard</Button>
              <Button variant="tonal" onClick={() => rate(4)}>Good</Button>
              <Button variant="contained" onClick={() => rate(5)}>Easy</Button>
            </Stack>
          </>
        )}
      </Stack>
    </Card>
  );
}

export default function Page() {
  const [tab, setTab] = useState(0);
  const mine = useApi<{ items: Word[] }>("/vocabulary");
  const daily = useApi<Daily>("/vocabulary/daily");
  const [draft, setDraft] = useState({ word: "", meaning: "", kannada: "" });
  const [error, setError] = useState<ApiError | null>(null);

  async function add(w: { word: string; meaning: string; kannada: string; example?: string }) {
    setError(null);
    try {
      await api("/vocabulary", { method: "POST", json: w });
      setDraft({ word: "", meaning: "", kannada: "" });
      await Promise.all([mine.reload(), daily.reload()]);
    } catch (e) {
      setError(e as ApiError);
    }
  }
  async function remove(id: string) {
    await api(`/vocabulary/${id}`, { method: "DELETE" });
    void mine.reload();
  }

  return (
    <>
      <title>Vocabulary · English Tutor</title>
      <PageHeader title="Vocabulary" subtitle="Save words, then review them at the right time." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 3 }}>
        <Tab label="Daily 5" />
        <Tab label="Review" />
        <Tab label={`My words${mine.data ? ` (${mine.data.items.length})` : ""}`} />
      </Tabs>
      {error && <Box sx={{ mb: 2 }}><ErrorRetry error={error} /></Box>}

      {tab === 0 && (
        <Stack spacing={2}>
          {daily.loading && <LoadingBlock />}
          {daily.error && <ErrorRetry error={daily.error} onRetry={daily.reload} />}
          {daily.data?.words.length === 0 && <Empty>You have saved every word in today&apos;s bank. Nice!</Empty>}
          <Grid container spacing={2}>
            {daily.data?.words.map((w) => (
              <Grid key={w.word} size={{ xs: 12, md: 6 }}>
                <Card sx={{ p: 2.5, height: "100%" }}>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Typography variant="h4" component="h2" sx={{ flex: 1 }}>{w.word}</Typography>
                      <ListenButton text={w.word} compact label={`Listen: ${w.word}`} />
                    </Stack>
                    <Typography>{w.meaning}</Typography>
                    {w.kannada && <Typography lang="kn" color="text.secondary">{w.kannada}</Typography>}
                    <Typography variant="body2" color="text.secondary">“{w.example}”</Typography>
                    <Button variant="tonal" onClick={() => add(w)} sx={{ alignSelf: "flex-start" }}>Save to my words</Button>
                  </Stack>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Stack>
      )}

      {tab === 1 && <Review onDone={() => mine.reload()} />}

      {tab === 2 && (
        <Stack spacing={3}>
          <Card sx={{ p: 2.5 }}>
            <Stack spacing={2}>
              <Typography variant="h5" component="h2">Add a word</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField label="Word" value={draft.word} onChange={(e) => setDraft({ ...draft, word: e.target.value })} />
                <TextField label="Meaning" value={draft.meaning} onChange={(e) => setDraft({ ...draft, meaning: e.target.value })} />
                <TextField label="Kannada (optional)" value={draft.kannada} onChange={(e) => setDraft({ ...draft, kannada: e.target.value })} slotProps={{ htmlInput: { lang: "kn" } }} />
              </Stack>
              <Button variant="contained" disabled={!draft.word.trim()} onClick={() => add(draft)} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>Add</Button>
            </Stack>
          </Card>
          {mine.loading && <LoadingBlock />}
          {mine.error && <ErrorRetry error={mine.error} onRetry={mine.reload} />}
          {mine.data?.items.length === 0 && <Empty>No saved words yet. Try the Daily 5.</Empty>}
          <Stack spacing={1}>
            {mine.data?.items.map((w) => (
              <Card key={w.id} sx={{ p: 2, display: "flex", alignItems: "center", gap: 1 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }}>{w.word}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{w.meaning} {w.kannada && <span lang="kn">· {w.kannada}</span>}</Typography>
                </Box>
                <ListenButton text={w.word} compact label={`Listen: ${w.word}`} />
                <IconButton onClick={() => remove(w.id)} aria-label={`Delete ${w.word}`}><DeleteOutline /></IconButton>
              </Card>
            ))}
          </Stack>
        </Stack>
      )}
    </>
  );
}
