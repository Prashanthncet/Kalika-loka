"use client";
import { useState } from "react";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ThumbDownOutlined from "@mui/icons-material/ThumbDownOutlined";
import ThumbUpOutlined from "@mui/icons-material/ThumbUpOutlined";
import { api, label } from "@/lib/client";
import ListenButton from "./ListenButton";

export type Issue = { category: string; span: string; replacement: string; explanation_simple: string; example: string };
export type TutorResult = {
  reply: string;
  original: string;
  corrected: string;
  natural_alternative: string;
  issues: Issue[];
  encouragement: string;
  retry_prompt: string;
  kannada_hint?: string;
  confidence: "high" | "medium" | "low";
};

export function Thumbs({ kind, refId }: { kind: "tutor" | "translate" | "speaking" | "writing"; refId?: string }) {
  const [done, setDone] = useState<boolean | null>(null);
  async function send(helpful: boolean) {
    setDone(helpful);
    await api("/feedback", { method: "POST", json: { kind, helpful, ref: refId } }).catch(() => setDone(null));
  }
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
      <Typography variant="caption" color="text.secondary">
        {done === null ? "Was this helpful?" : "Thanks for the feedback"}
      </Typography>
      <IconButton size="small" aria-label="Helpful" aria-pressed={done === true} color={done === true ? "primary" : "default"} onClick={() => send(true)}>
        <ThumbUpOutlined fontSize="small" />
      </IconButton>
      <IconButton size="small" aria-label="Not helpful" aria-pressed={done === false} color={done === false ? "primary" : "default"} onClick={() => send(false)}>
        <ThumbDownOutlined fontSize="small" />
      </IconButton>
    </Stack>
  );
}

/** Every correction teaches: original, corrected, natural alternative, category, simple explanation, example, retry. */
export default function Correction({ r, degraded, kind = "tutor" }: { r: TutorResult; degraded?: boolean; kind?: "tutor" | "speaking" }) {
  const changed = r.corrected && r.corrected.trim() !== r.original.trim();
  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: "surfaceContainerLow" }}>
      <Stack spacing={1.5}>
        {degraded && <Chip size="small" color="warning" label="Basic feedback only" sx={{ alignSelf: "flex-start" }} />}
        <Typography>{r.reply}</Typography>
        {r.original && changed && (
          <Stack spacing={0.5}>
            <Typography variant="caption" color="text.secondary">You wrote</Typography>
            <Typography sx={{ textDecoration: "line-through", textDecorationColor: "var(--mui-palette-error-main)" }}>{r.original}</Typography>
            <Typography variant="caption" color="text.secondary">Corrected</Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Typography sx={{ fontWeight: 600 }}>{r.corrected}</Typography>
              <ListenButton text={r.corrected} compact label="Listen to the corrected sentence" />
            </Stack>
          </Stack>
        )}
        {r.natural_alternative && r.natural_alternative.trim() !== r.corrected.trim() && (
          <Stack>
            <Typography variant="caption" color="text.secondary">More natural</Typography>
            <Typography>{r.natural_alternative}</Typography>
          </Stack>
        )}
        {r.issues.map((i, k) => (
          <Stack key={k} spacing={0.5} sx={{ p: 1.5, borderRadius: 3, bgcolor: "surfaceContainer" }}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip size="small" label={label(i.category)} />
              {i.span && <Typography variant="body2">{i.span} → <b>{i.replacement}</b></Typography>}
            </Stack>
            <Typography variant="body2">{i.explanation_simple}</Typography>
            {i.example && <Typography variant="body2" color="text.secondary">Example: {i.example}</Typography>}
          </Stack>
        ))}
        {r.kannada_hint && (
          <Typography variant="body2" lang="kn" sx={{ p: 1.5, borderRadius: 3, bgcolor: "tertiaryContainer.main", color: "tertiaryContainer.contrastText" }}>
            {r.kannada_hint}
          </Typography>
        )}
        {r.encouragement && <Typography color="primary">{r.encouragement}</Typography>}
        {r.retry_prompt && <Typography sx={{ fontWeight: 500 }}>Try again: {r.retry_prompt}</Typography>}
        <Thumbs kind={kind} />
      </Stack>
    </Card>
  );
}
