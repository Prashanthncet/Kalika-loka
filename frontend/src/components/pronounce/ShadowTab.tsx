"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Recorder from "@/components/Recorder";
import { ErrorRetry, Eyebrow, Panel, Tag } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { PlayButton, SpeedToggle } from "./PlayButton";
import Stepper from "./Stepper";
import type { Cmp, Sentence } from "./types";
import { Legend, WordChips } from "./WordChips";

/** Shadowing: hear a sentence, repeat it straight away, see which words the recogniser picked up. */
export default function ShadowTab({ sentences, audioConsent, rate, setRate }: { sentences: Sentence[]; audioConsent: boolean; rate: number; setRate: (r: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [heard, setHeard] = useState("");
  const [cmp, setCmp] = useState<Cmp | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [hide, setHide] = useState(false);
  const s = sentences[idx];

  async function compare(text = heard) {
    if (!text.trim()) return;
    setError(null);
    try {
      setCmp(await api<Cmp>("/pronunciation/compare", { method: "POST", json: { target: s.text, heard: text, mode: "shadow" } }));
    } catch (e) {
      setError(e as ApiError);
    }
  }

  return (
    <Stack spacing={2.5}>
      <Panel pad={3.5}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
            <Eyebrow sx={{ mr: 1 }}>Shadowing</Eyebrow>
            <Tag>{label(s.level)}</Tag>
            {s.focus && <Tag tone="accent">{s.focus}</Tag>}
          </Stack>
          <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 25, sm: 32 }, filter: hide ? "blur(8px)" : "none", transition: "filter 200ms", userSelect: hide ? "none" : "auto" }} aria-hidden={hide}>
            {s.text}
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={3} sx={{ alignItems: "center" }}>
            <PlayButton text={s.text} rate={rate} label="Play, then repeat at once" />
            <Stack spacing={1.25} sx={{ alignItems: { xs: "center", sm: "flex-start" } }}>
              <SpeedToggle rate={rate} onChange={setRate} />
              <Button size="small" onClick={() => setHide((h) => !h)}>
                {hide ? "Show the sentence" : "Hide the sentence (harder)"}
              </Button>
            </Stack>
          </Stack>
          <Box sx={{ borderTop: 1, borderColor: "divider", pt: 2 }}>
            <Typography sx={{ fontWeight: 650, mb: 1 }}>Now say it, straight after the voice. Copy its rhythm, not just the words.</Typography>
            <Recorder
              audioConsent={audioConsent}
              label="Say it"
              onTranscript={(x) => {
                setHeard(x);
                void compare(x);
              }}
            />
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
            <TextField fullWidth label="What the recogniser heard (edit or type)" value={heard} onChange={(e) => setHeard(e.target.value)} />
            <Button variant="tonal" onClick={() => compare()} disabled={!heard.trim()} sx={{ flexShrink: 0 }}>
              Compare
            </Button>
          </Stack>
          {error && <ErrorRetry error={error} onRetry={() => compare()} />}
          {cmp && (
            <Stack spacing={1.25} role="status">
              <WordChips label="Words the recogniser heard" ops={cmp.words.map((w) => (w.heard ? { type: "ok", word: w.word } : { type: "missing", word: w.word }))} />
              <Legend items={["ok", "miss"]} />
              <Typography>
                {cmp.missed.length === 0 ? "The recogniser picked up every word. Try it at normal speed, or with the sentence hidden." : `Not picked up: ${cmp.missed.join(", ")}. Play it again and focus on those words.`}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {cmp.limitations}
              </Typography>
            </Stack>
          )}
        </Stack>
      </Panel>
      <Stepper
        idx={idx}
        total={sentences.length}
        onGo={(i) => {
          setIdx(i);
          setHeard("");
          setCmp(null);
        }}
        nextLabel="Next sentence"
      />
    </Stack>
  );
}
