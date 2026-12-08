"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ThumbDownOutlined from "@mui/icons-material/ThumbDownOutlined";
import ThumbUpOutlined from "@mui/icons-material/ThumbUpOutlined";
import { api, label } from "@/lib/client";
import ListenButton from "./ListenButton";
import { Tag } from "./ui";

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
    <Stack direction="row" spacing={0.25} sx={{ alignItems: "center" }}>
      <Typography className="serif" sx={{ fontSize: 15, color: "text.secondary", mr: 0.5 }}>
        {done === null ? "Was this helpful?" : "Thanks for the feedback"}
      </Typography>
      <IconButton size="small" aria-label="Helpful" aria-pressed={done === true} color={done === true ? "primary" : "default"} onClick={() => send(true)}>
        <ThumbUpOutlined sx={{ fontSize: 18 }} />
      </IconButton>
      <IconButton size="small" aria-label="Not helpful" aria-pressed={done === false} color={done === false ? "primary" : "default"} onClick={() => send(false)}>
        <ThumbDownOutlined sx={{ fontSize: 18 }} />
      </IconButton>
    </Stack>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <Typography variant="overline" component="p" sx={{ color: "text.disabled", lineHeight: 1.4, fontSize: "0.66rem" }}>
    {children}
  </Typography>
);

/** Every correction teaches: original, corrected, natural alternative, category, simple explanation, example, retry. */
export default function Correction({ r, degraded, kind = "tutor" }: { r: TutorResult; degraded?: boolean; kind?: "tutor" | "speaking" }) {
  const changed = r.corrected && r.corrected.trim() !== r.original.trim();
  return (
    <Card sx={{ p: { xs: 2, sm: 2.75 } }}>
      <Stack spacing={2}>
        {degraded && (
          <Tag tone="accent" sx={{ alignSelf: "flex-start" }}>
            Basic feedback only
          </Tag>
        )}
        <Typography sx={{ fontSize: 16, lineHeight: 1.6 }}>{r.reply}</Typography>

        {r.original && changed && (
          <Box sx={{ display: "grid", gap: 1.25, p: { xs: 1.5, sm: 2 }, borderRadius: "16px", bgcolor: "surfaceContainer" }}>
            <Box>
              <Label>You wrote</Label>
              <Typography sx={{ color: "text.secondary", textDecoration: "line-through", textDecorationColor: "var(--mui-palette-error-main)", textDecorationThickness: "1.5px", overflowWrap: "anywhere" }}>{r.original}</Typography>
            </Box>
            <Box sx={{ pl: 1.5, borderLeft: 2, borderColor: "sage.main" }}>
              <Label>Corrected</Label>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                <Typography sx={{ fontWeight: 650, fontSize: 16.5, letterSpacing: "-0.01em", flex: 1, overflowWrap: "anywhere" }}>{r.corrected}</Typography>
                <ListenButton text={r.corrected} compact label="Listen to the corrected sentence" />
              </Stack>
            </Box>
          </Box>
        )}

        {r.natural_alternative && r.natural_alternative.trim() !== r.corrected.trim() && (
          <Box>
            <Label>More natural</Label>
            <Typography className="serif" sx={{ fontSize: 21, lineHeight: 1.3, overflowWrap: "anywhere" }}>
              “{r.natural_alternative}”
            </Typography>
          </Box>
        )}

        {r.issues.length > 0 && (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            {r.issues.map((i, k) => (
              <Stack key={k} spacing={0.75} sx={{ py: 1.5, borderBottom: 1, borderColor: "divider" }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  <Tag tone="accent">{label(i.category)}</Tag>
                  {i.span && (
                    <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                      <Box component="span" sx={{ color: "text.secondary", textDecoration: "line-through" }}>
                        {i.span}
                      </Box>{" "}
                      → <b>{i.replacement}</b>
                    </Typography>
                  )}
                </Stack>
                <Typography variant="body2">{i.explanation_simple}</Typography>
                {i.example && (
                  <Typography variant="body2" color="text.secondary">
                    <Box component="span" className="serif" sx={{ fontSize: 15 }}>
                      e.g.
                    </Box>{" "}
                    {i.example}
                  </Typography>
                )}
              </Stack>
            ))}
          </Box>
        )}

        {r.kannada_hint && (
          <Typography variant="body2" lang="kn" className="kn" sx={{ p: 1.5, borderRadius: "14px", bgcolor: "sage.soft", color: "text.primary", lineHeight: 1.7 }}>
            {r.kannada_hint}
          </Typography>
        )}
        {r.encouragement && (
          <Typography className="serif" sx={{ fontSize: 19, color: "primary.main", lineHeight: 1.3 }}>
            {r.encouragement}
          </Typography>
        )}
        {r.retry_prompt && (
          <Typography sx={{ fontWeight: 600 }}>
            <Box component="span" sx={{ color: "primary.main" }}>
              Try again:
            </Box>{" "}
            {r.retry_prompt}
          </Typography>
        )}
        <Box sx={{ pt: 0.5, mb: -1 }}>
          <Thumbs kind={kind} />
        </Box>
      </Stack>
    </Card>
  );
}
