"use client";
import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ListenButton from "@/components/ListenButton";
import Recorder from "@/components/Recorder";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Target = { id: string; text: string; tip?: string; syllables: { word: string; parts: string[] }[] };
type Cmp = { words: { word: string; heard: boolean }[]; missed: string[]; matchRate: number; limitations: string };

export default function Page() {
  const targets = useApi<{ targets: Target[] }>("/pronunciation/targets");
  const me = useApi<{ audioConsent: boolean }>("/me");
  const [idx, setIdx] = useState(0);
  const [heard, setHeard] = useState("");
  const [cmp, setCmp] = useState<Cmp | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const t = targets.data?.targets[idx];

  async function compare(text = heard) {
    if (!t || !text.trim()) return;
    setError(null);
    try {
      setCmp(await api<Cmp>("/pronunciation/compare", { method: "POST", json: { target: t.text, heard: text } }));
    } catch (e) {
      setError(e as ApiError);
    }
  }

  return (
    <>
      <title>Pronunciation · English Tutor</title>
      <PageHeader title="Pronunciation practice" subtitle="Listen, repeat, and see what the recogniser heard." />
      {(targets.loading || me.loading) && <LoadingBlock rows={2} />}
      {targets.error && <ErrorRetry error={targets.error} onRetry={targets.reload} />}
      {t && me.data && (
        <Stack spacing={3} sx={{ maxWidth: 760 }}>
          <Alert severity="info">
            This tool compares words from your recording with the target. It is a practice aid, <b>not</b> a pronunciation score or an accent test.
          </Alert>
          <Card sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Typography variant="overline" color="text.secondary">Sentence {idx + 1} of {targets.data!.targets.length}</Typography>
              <Typography variant="h3" component="h2">{t.text}</Typography>
              <ListenButton text={t.text} label="1. Listen" />
              <Stack direction="row" useFlexGap spacing={2} sx={{ flexWrap: "wrap" }} aria-label="Syllable guide">
                {t.syllables.map((s, i) => (
                  <Box key={i}>
                    <Typography sx={{ fontWeight: 600 }}>{s.word}</Typography>
                    <Typography variant="body2" color="text.secondary">{s.parts.join(" · ")}</Typography>
                  </Box>
                ))}
              </Stack>
              <Typography variant="caption" color="text.secondary">Syllable split is an approximate guide.</Typography>
              {t.tip && <Typography>Tip: {t.tip}</Typography>}
              <Typography variant="h6" component="h3">2. Repeat it</Typography>
              <Recorder audioConsent={me.data.audioConsent} onTranscript={(x) => { setHeard(x); void compare(x); }} />
              <TextField label="What the recogniser heard (edit or type to compare)" value={heard} onChange={(e) => setHeard(e.target.value)} />
              <Button variant="tonal" onClick={() => compare()} disabled={!heard.trim()} sx={{ alignSelf: "flex-start" }}>Compare</Button>
              {error && <ErrorRetry error={error} onRetry={() => compare()} />}
              {cmp && (
                <Stack spacing={1.5} role="status">
                  <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                    {cmp.words.map((w, i) => (
                      <Chip key={i} label={w.word} color={w.heard ? "success" : "warning"} variant={w.heard ? "filled" : "outlined"} />
                    ))}
                  </Stack>
                  <Typography>
                    {cmp.matchRate === 100 ? "Every word was recognised. Great job!" : `${cmp.matchRate}% of words matched. Practise: ${cmp.missed.join(", ")}.`}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">{cmp.limitations}</Typography>
                </Stack>
              )}
            </Stack>
          </Card>
          <Stack direction="row" spacing={1.5}>
            <Button disabled={idx === 0} onClick={() => { setIdx(idx - 1); setCmp(null); setHeard(""); }}>Previous</Button>
            <Button variant="contained" disabled={idx >= targets.data!.targets.length - 1} onClick={() => { setIdx(idx + 1); setCmp(null); setHeard(""); }}>Next sentence</Button>
          </Stack>
        </Stack>
      )}
    </>
  );
}
