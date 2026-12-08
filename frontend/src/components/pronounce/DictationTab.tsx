"use client";
import { useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ErrorRetry, Eyebrow, Panel, Tag } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { PlayButton, SpeedToggle } from "./PlayButton";
import Stepper from "./Stepper";
import type { Sentence } from "./types";
import { type DiffOp, Legend, WordChips } from "./WordChips";

type Result = { ops: DiffOp[]; correct: number; total: number; perfect: boolean };

/** Dictation: listen, type what you hear, see a word-by-word diff. */
export default function DictationTab({ sentences, rate, setRate }: { sentences: Sentence[]; rate: number; setRate: (r: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const s = sentences[idx];

  async function check() {
    setError(null);
    try {
      setRes(await api<Result>("/pronunciation/dictation", { method: "POST", json: { target: s.text, typed } }));
    } catch (e) {
      setError(e as ApiError);
    }
  }

  return (
    <Stack spacing={2.5}>
      <Panel pad={3.5}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Eyebrow sx={{ mr: 1 }}>Dictation</Eyebrow>
            <Tag>{label(s.level)}</Tag>
          </Stack>
          <Typography className="serif" sx={{ fontSize: { xs: 22, sm: 26 }, lineHeight: 1.25 }}>
            Listen, then type exactly what you hear.
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={3} sx={{ alignItems: "center" }}>
            <PlayButton text={s.text} rate={rate} label="Play the sentence" />
            <Stack spacing={1} sx={{ alignItems: { xs: "center", sm: "flex-start" } }}>
              <SpeedToggle rate={rate} onChange={setRate} />
              <Typography variant="caption" color="text.secondary">
                Play it as many times as you like.
              </Typography>
            </Stack>
          </Stack>
          <TextField
            label="Type the sentence"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && typed.trim() && void check()}
            autoComplete="off"
            slotProps={{ htmlInput: { maxLength: 500, spellCheck: false, autoCapitalize: "off" } }}
          />
          <Button variant="contained" onClick={check} disabled={!typed.trim()} sx={{ alignSelf: { sm: "flex-start" } }}>
            Check
          </Button>
          {error && <ErrorRetry error={error} onRetry={check} />}
          {res && (
            <Stack spacing={1.25} role="status">
              <Typography sx={{ fontWeight: 700 }}>
                {res.perfect ? "Exactly right." : `${res.correct} of ${res.total} words right.`}
              </Typography>
              <WordChips label="Your dictation compared word by word" ops={res.ops} />
              <Legend items={["ok", "miss", "extra"]} />
              {!res.perfect && (
                <Typography color="text.secondary">
                  The sentence: <span className="serif" style={{ fontSize: 18 }}>{s.text}</span>
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Capital letters and punctuation do not count; spelling does.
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
          setTyped("");
          setRes(null);
        }}
        nextLabel="Next sentence"
      />
    </Stack>
  );
}
