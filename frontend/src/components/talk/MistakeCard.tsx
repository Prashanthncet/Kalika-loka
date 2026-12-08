"use client";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import { motion } from "motion/react";
import { Tag } from "@/components/ui";
import { label } from "@/lib/client";

export type MistakeItem = {
  id: string;
  category: string;
  source: string;
  original: string;
  corrected: string;
  explanation: string;
  example: string;
  stage: number;
  nextReviewAt: string;
  lapses: number;
  mastered: boolean;
  createdAt: string;
};

export const STEPS = [1, 3, 7, 14, 30];

export function whenDue(iso: string) {
  const d = new Date(iso).getTime() - Date.now();
  if (d <= 0) return "due now";
  const days = Math.ceil(d / 86_400_000);
  return days === 1 ? "review tomorrow" : `review in ${days} days`;
}

/** Five dots for the 1/3/7/14/30-day ladder. */
export function StageDots({ stage, mastered }: { stage: number; mastered: boolean }) {
  return (
    <Stack direction="row" spacing={0.5} aria-label={mastered ? "Mastered" : `Step ${stage + 1} of 5`}>
      {STEPS.map((d, i) => (
        <Tooltip key={d} title={`${d}-day review`}>
          <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: mastered || i < stage ? "sage.main" : i === stage ? "primary.main" : "divider" }} />
        </Tooltip>
      ))}
    </Stack>
  );
}

export default function MistakeCard({ m, index, onDelete }: { m: MistakeItem; index: number; onDelete: (id: string) => void }) {
  return (
    <Box
      component={motion.div}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3, delay: Math.min(index, 10) * 0.03 }}
      sx={{ p: 2.25, border: 1, borderColor: "divider", borderRadius: "20px", bgcolor: "background.paper", minWidth: 0 }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.25 }}>
        <Tag tone={m.mastered ? "sage" : "accent"}>{label(m.category)}</Tag>
        {m.source && <Tag>{label(m.source)}</Tag>}
        <Box sx={{ flex: 1 }} />
        <IconButton size="small" aria-label="Remove from mistake book" onClick={() => onDelete(m.id)} sx={{ color: "text.disabled", width: 36, height: 36 }}>
          <DeleteOutlineRounded fontSize="small" />
        </IconButton>
      </Stack>
      {m.original && (
        <Typography sx={{ color: "text.secondary", textDecoration: "line-through", textDecorationColor: "var(--mui-palette-primary-main)", overflowWrap: "anywhere" }}>{m.original}</Typography>
      )}
      {m.corrected && <Typography sx={{ fontWeight: 700, fontSize: 17, overflowWrap: "anywhere" }}>{m.corrected}</Typography>}
      {m.explanation && (
        <Typography className="serif" sx={{ color: "text.secondary", fontSize: 16, mt: 0.5, lineHeight: 1.35 }}>
          {m.explanation}
        </Typography>
      )}
      {m.example && m.example !== m.corrected && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, overflowWrap: "anywhere" }}>
          e.g. {m.example}
        </Typography>
      )}
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mt: 1.5 }}>
        <StageDots stage={m.stage} mastered={m.mastered} />
        <Typography variant="caption" color="text.secondary">
          {m.mastered ? "Mastered" : whenDue(m.nextReviewAt)}
          {m.lapses > 0 ? ` · missed ${m.lapses}×` : ""}
        </Typography>
      </Stack>
    </Box>
  );
}
