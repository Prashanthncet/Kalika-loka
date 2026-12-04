"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import BookmarkBorderOutlined from "@mui/icons-material/BookmarkBorderOutlined";
import BookmarkOutlined from "@mui/icons-material/BookmarkOutlined";
import Correction, { TutorResult, Thumbs } from "@/components/Correction";
import ListenButton from "@/components/ListenButton";
import { Empty, ErrorRetry, PageHeader, Spinner } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Result = {
  id: string;
  source: string;
  draft: string | null;
  engine: string;
  natural_english: string;
  professional_english: string;
  literal_meaning: string;
  phrases: { kannada: string; english: string }[];
  vocabulary: { word: string; meaning: string; kannada: string }[];
  grammar_note: string;
  try_prompt: string;
};
type History = { items: { id: string; source: string; saved: boolean; result: Result }[] };

function EnglishToKannada() {
  const [text, setText] = useState("");
  const [out, setOut] = useState<{ kannada: string; engine: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    setOut(null);
    try {
      setOut(await api("/translate/english", { method: "POST", json: { text } }));
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 720 }}>
      <TextField label="Type in English" value={text} onChange={(e) => setText(e.target.value)} multiline minRows={3} maxRows={8} slotProps={{ htmlInput: { maxLength: 500 } }} helperText={`${text.length}/500`} />
      <Button variant="contained" size="large" onClick={go} disabled={busy || !text.trim()} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
        Show me in Kannada
      </Button>
      {busy && <Spinner label="Translating…" />}
      {error && <ErrorRetry error={error} onRetry={go} />}
      {out && (
        <Card sx={{ p: 2.5 }}>
          <Typography variant="overline" color="text.secondary">Kannada</Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Typography variant="h4" component="p" lang="kn" sx={{ flex: 1 }}>{out.kannada}</Typography>
            <ListenButton text={out.kannada} lang="kn" compact label="Listen in Kannada" />
          </Stack>
          <Typography variant="caption" color="text.secondary">Made with: {out.engine}. Machine translation: check important meanings with a teacher.</Typography>
        </Card>
      )}
    </Stack>
  );
}

export default function Page() {
  const [dir, setDir] = useState<"kn" | "en">("kn");
  const [text, setText] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [attempt, setAttempt] = useState("");
  const [fb, setFb] = useState<{ r: TutorResult; degraded: boolean } | null>(null);
  const [fbBusy, setFbBusy] = useState(false);
  const [savedWords, setSavedWords] = useState<string[]>([]);
  const history = useApi<History>("/translate");

  async function translate(src = text) {
    if (!src.trim()) return;
    setBusy(true);
    setError(null);
    setRes(null);
    setFb(null);
    setAttempt("");
    setSaved(false);
    setSavedWords([]);
    try {
      setRes(await api<Result>("/translate", { method: "POST", json: { text: src } }));
      void history.reload();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  async function toggleSave() {
    if (!res) return;
    await api(`/translate/${res.id}`, { method: "PATCH", json: { saved: !saved } });
    setSaved(!saved);
  }

  async function saveWord(w: Result["vocabulary"][number]) {
    try {
      await api("/vocabulary", { method: "POST", json: { word: w.word, meaning: w.meaning, kannada: w.kannada, example: res?.natural_english ?? "" } });
    } catch (e) {
      if ((e as ApiError).code !== "exists") return setError(e as ApiError);
    }
    setSavedWords((s) => [...s, w.word]);
  }

  async function checkAttempt() {
    if (!attempt.trim()) return;
    setFbBusy(true);
    try {
      const r = await api<{ degraded: boolean; result: TutorResult }>("/tutor/chat", { method: "POST", json: { mode: "correct", message: attempt } });
      setFb({ r: r.result, degraded: r.degraded });
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setFbBusy(false);
    }
  }

  return (
    <>
      <title>Translate · English Tutor</title>
      <PageHeader title={dir === "kn" ? "Kannada to English" : "English to Kannada"} subtitle={dir === "kn" ? "Learn how to say it, not just what it means." : "Check what an English sentence means in Kannada."} />
      <ToggleButtonGroup exclusive value={dir} onChange={(_, v) => v && setDir(v)} color="primary" aria-label="Translation direction" sx={{ mb: 3, "& .MuiToggleButtonGroup-grouped": { border: 1, borderColor: "divider", borderRadius: "100px !important", px: 2.5 } }}>
        <ToggleButton value="kn">ಕನ್ನಡ → English</ToggleButton>
        <ToggleButton value="en">English → ಕನ್ನಡ</ToggleButton>
      </ToggleButtonGroup>
      {dir === "en" ? <EnglishToKannada /> : (
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Stack spacing={2}>
            <TextField
              label="Type in Kannada"
              value={text}
              onChange={(e) => setText(e.target.value)}
              multiline
              minRows={3}
              maxRows={8}
              slotProps={{ htmlInput: { lang: "kn", maxLength: 500 } }}
              helperText={`${text.length}/500`}
            />
            <Button variant="contained" size="large" onClick={() => translate()} disabled={busy || !text.trim()} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
              Translate and teach me
            </Button>
            {busy && <Spinner label="Translating and preparing your lesson…" />}
            {error && <ErrorRetry error={error} onRetry={() => translate()} />}

            {res && (
              <Stack spacing={2}>
                <Card sx={{ p: 2.5 }}>
                  <Stack spacing={2}>
                    <Box>
                      <Typography variant="overline" color="text.secondary">Natural English</Typography>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Typography variant="h4" component="p" sx={{ flex: 1 }}>{res.natural_english}</Typography>
                        <ListenButton text={res.natural_english} compact label="Listen to natural English" />
                      </Stack>
                    </Box>
                    <Box>
                      <Typography variant="overline" color="text.secondary">Professional English</Typography>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Typography sx={{ flex: 1, fontSize: "1.125rem" }}>{res.professional_english}</Typography>
                        <ListenButton text={res.professional_english} compact label="Listen to professional English" />
                      </Stack>
                    </Box>
                    {res.literal_meaning && (
                      <Box>
                        <Typography variant="overline" color="text.secondary">Literal meaning</Typography>
                        <Typography>{res.literal_meaning}</Typography>
                      </Box>
                    )}
                    <Typography variant="caption" color="text.secondary">Made with: {res.engine}</Typography>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
                      <Button startIcon={saved ? <BookmarkOutlined /> : <BookmarkBorderOutlined />} onClick={toggleSave} variant="tonal">
                        {saved ? "Saved" : "Save phrase"}
                      </Button>
                      <Thumbs kind="translate" refId={res.id} />
                    </Stack>
                  </Stack>
                </Card>

                {res.phrases.length > 0 && (
                  <Card sx={{ p: 2.5 }}>
                    <Typography variant="h5" component="h2" gutterBottom>Phrase by phrase</Typography>
                    <Stack divider={<Divider />} spacing={1}>
                      {res.phrases.map((p, i) => (
                        <Stack key={i} direction={{ xs: "column", sm: "row" }} spacing={{ xs: 0, sm: 2 }} sx={{ py: 0.5 }}>
                          <Typography lang="kn" sx={{ flex: 1 }}>{p.kannada}</Typography>
                          <Typography sx={{ flex: 1, fontWeight: 500 }}>{p.english}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </Card>
                )}

                {res.vocabulary.length > 0 && (
                  <Card sx={{ p: 2.5 }}>
                    <Typography variant="h5" component="h2" gutterBottom>Key words</Typography>
                    <Stack spacing={1.5}>
                      {res.vocabulary.map((w) => (
                        <Stack key={w.word} direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 600 }}>{w.word}</Typography>
                            <Typography variant="body2" color="text.secondary">{w.meaning} <span lang="kn">{w.kannada && `· ${w.kannada}`}</span></Typography>
                          </Box>
                          <Button size="small" variant="outlined" disabled={savedWords.includes(w.word)} onClick={() => saveWord(w)}>
                            {savedWords.includes(w.word) ? "Saved" : "Save"}
                          </Button>
                        </Stack>
                      ))}
                    </Stack>
                  </Card>
                )}

                {res.grammar_note && (
                  <Card sx={{ p: 2.5, bgcolor: "tertiaryContainer.main", color: "tertiaryContainer.contrastText" }}>
                    <Typography variant="h6" component="h2">Grammar note</Typography>
                    <Typography>{res.grammar_note}</Typography>
                  </Card>
                )}

                <Card sx={{ p: 2.5 }}>
                  <Stack spacing={1.5}>
                    <Typography variant="h5" component="h2">Now try in English</Typography>
                    <Typography color="text.secondary">{res.try_prompt}</Typography>
                    <TextField label="Your English sentence" value={attempt} onChange={(e) => setAttempt(e.target.value)} multiline maxRows={4} />
                    <Button variant="contained" onClick={checkAttempt} disabled={fbBusy || !attempt.trim()} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                      Check my sentence
                    </Button>
                    {fbBusy && <Spinner label="Checking…" />}
                    {fb && <Correction r={fb.r} degraded={fb.degraded} />}
                  </Stack>
                </Card>
              </Stack>
            )}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Typography variant="h5" component="h2" sx={{ mb: 1.5 }}>Your history</Typography>
          {history.data?.items.length === 0 && <Empty>Your translations will appear here.</Empty>}
          <Stack spacing={1}>
            {history.data?.items.slice(0, 15).map((h) => (
              <Card key={h.id} sx={{ p: 1.5 }}>
                <Button fullWidth onClick={() => { setText(h.source); setRes({ ...h.result, id: h.id, source: h.source }); setSaved(h.saved); setFb(null); }} sx={{ justifyContent: "flex-start", textAlign: "left", borderRadius: 2, display: "block" }}>
                  <Typography lang="kn" noWrap>{h.source}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>{h.result?.natural_english}</Typography>
                </Button>
              </Card>
            ))}
          </Stack>
        </Grid>
      </Grid>
      )}
    </>
  );
}
