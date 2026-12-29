"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ListenButton from "@/components/ListenButton";
import Recorder from "@/components/Recorder";
import { EmptyState, ErrorRetry, Eyebrow, LoadingBlock, Panel } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import Stepper from "./Stepper";
import type { Cmp } from "./types";
import { Legend, WordChips } from "./WordChips";

type Target = { id: string; text: string; tip?: string; syllables: { word: string; parts: string[] }[] };

/** The original listen-and-repeat practice with a syllable guide. */
export default function RepeatTab({ audioConsent }: { audioConsent: boolean }) {
  const targets = useApi<{ targets: Target[] }>("/pronunciation/targets");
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

  if (targets.loading) return <LoadingBlock rows={2} />;
  if (targets.error) return <ErrorRetry error={targets.error} onRetry={targets.reload} />;
  if (!t) return <EmptyState title="No sentences yet" />;
  return (
    <Stack spacing={2.5}>
      <Panel pad={3.5}>
        <Stack spacing={2.5}>
          <Eyebrow>Listen and repeat</Eyebrow>
          <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 26, sm: 32 } }}>
            {t.text}
          </Typography>
          <Box>
            <ListenButton text={t.text} label="Listen" />
          </Box>
          <Stack direction="row" useFlexGap spacing={2} sx={{ flexWrap: "wrap" }} aria-label="Syllable guide">
            {t.syllables.map((s, i) => (
              <Box key={i}>
                <Typography sx={{ fontWeight: 650 }}>{s.word}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {s.parts.join(" · ")}
                </Typography>
              </Box>
            ))}
          </Stack>
          <Typography variant="caption" color="text.secondary">
            The syllable split is an approximate guide.
          </Typography>
          {t.tip && <Typography className="serif" sx={{ fontSize: 18 }}>Tip: {t.tip}</Typography>}
          <Recorder
            audioConsent={audioConsent}
            label="Say it"
            onTranscript={(x) => {
              setHeard(x);
              void compare(x);
            }}
          />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
            <TextField fullWidth label="What the recogniser heard (edit or type)" value={heard} onChange={(e) => setHeard(e.target.value)} />
            <Button variant="tonal" onClick={() => compare()} disabled={!heard.trim()} sx={{ flexShrink: 0 }}>
              Compare
            </Button>
          </Stack>
          {error && <ErrorRetry error={error} onRetry={() => compare()} />}
          {cmp && (
            <Stack spacing={1.25} role="status">
              <WordChips label="Words compared" ops={cmp.words.map((w) => (w.heard ? { type: "ok", word: w.word } : { type: "missing", word: w.word }))} />
              <Legend items={["ok", "miss"]} />
              <Typography>{cmp.missed.length === 0 ? "Every word was recognised." : `Practise: ${cmp.missed.join(", ")}.`}</Typography>
              <Typography variant="caption" color="text.secondary">
                {cmp.limitations}
              </Typography>
            </Stack>
          )}
        </Stack>
      </Panel>
      <Stepper
        idx={idx}
        total={targets.data!.targets.length}
        onGo={(i) => {
          setIdx(i);
          setCmp(null);
          setHeard("");
        }}
        nextLabel="Next sentence"
      />
    </Stack>
  );
}
