"use client";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { motion } from "motion/react";
import ListenButton from "@/components/ListenButton";
import type { TalkCorrection, TalkMetrics, TalkSlip } from "./types";

const enter = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } };

/** Tutor line on paper, serif-free and calm; streams word by word while `streaming`. */
export function TutorBubble({ text, streaming, kannadaHint }: { text: string; streaming?: boolean; kannadaHint?: string }) {
  return (
    <Stack component={motion.div} {...enter} spacing={0.75} sx={{ alignSelf: "flex-start", maxWidth: { xs: "92%", sm: "78%" } }}>
      <Typography variant="overline" sx={{ color: "text.disabled", lineHeight: 1, pl: 0.5 }}>
        Kalika
      </Typography>
      <Box sx={{ px: 2.25, py: 1.5, bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: "22px 22px 22px 6px", display: "flex", gap: 1, alignItems: "flex-start" }}>
        <Typography sx={{ fontSize: { xs: 16.5, md: 17.5 }, lineHeight: 1.55, flex: 1, overflowWrap: "anywhere" }}>
          {text}
          {streaming && (
            <Box component="span" aria-hidden sx={{ display: "inline-block", width: 7, height: 17, ml: 0.5, verticalAlign: "-2px", bgcolor: "primary.main", borderRadius: 1, animation: "klBlink 1s steps(2) infinite", "@keyframes klBlink": { "50%": { opacity: 0 } } }} />
          )}
        </Typography>
        {!streaming && text && (
          <Box sx={{ mt: -0.75, mr: -1 }}>
            <ListenButton text={text} compact label="Hear this again" />
          </Box>
        )}
      </Box>
      {kannadaHint && (
        <Typography className="kn" variant="body2" color="text.secondary" sx={{ pl: 1 }}>
          {kannadaHint}
        </Typography>
      )}
    </Stack>
  );
}

/** Learner line in ink, with the one correction chip, the "more natural" version and per-turn numbers. */
export function LearnerBubble({ text, spoken, metrics, correction, natural, slips }: { text: string; spoken: boolean; metrics?: TalkMetrics; correction?: TalkCorrection | null; natural?: string; slips?: TalkSlip[] }) {
  const facts = metrics ? [`${metrics.words} words`, metrics.wpm ? `${metrics.wpm} wpm` : null, metrics.fillers ? `${metrics.fillers} filler${metrics.fillers > 1 ? "s" : ""}` : null].filter(Boolean) : [];
  return (
    <Stack component={motion.div} {...enter} spacing={0.75} sx={{ alignSelf: "flex-end", alignItems: "flex-end", maxWidth: { xs: "92%", sm: "78%" } }}>
      <Box sx={{ px: 2.25, py: 1.5, bgcolor: "ink", color: "background.default", borderRadius: "22px 22px 6px 22px" }}>
        <Typography sx={{ fontSize: { xs: 16, md: 17 }, lineHeight: 1.55, color: "inherit", overflowWrap: "anywhere" }}>{text}</Typography>
      </Box>
      {correction && (
        <Box
          component={motion.div}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          sx={{ px: 1.5, py: 1, borderRadius: "14px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", maxWidth: "100%" }}
        >
          <Typography variant="body2" sx={{ color: "inherit", overflowWrap: "anywhere" }}>
            <Box component="span" aria-hidden sx={{ mr: 0.75 }}>
              ✎
            </Box>
            <Box component="span" sx={{ textDecoration: "line-through", textDecorationColor: "currentColor", opacity: 0.7 }}>
              {correction.original}
            </Box>
            <Box component="span" sx={{ mx: 0.75 }}>
              →
            </Box>
            <b>{correction.corrected}</b>
          </Typography>
          {correction.why && (
            <Typography className="serif" sx={{ fontSize: 15.5, color: "inherit", opacity: 0.9, lineHeight: 1.3, mt: 0.25 }}>
              {correction.why}
            </Typography>
          )}
        </Box>
      )}
      {natural && natural.trim().toLowerCase() !== text.trim().toLowerCase() && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "right", overflowWrap: "anywhere" }}>
          <Box component="span" sx={{ fontWeight: 700, color: "sage.main" }}>
            More natural:
          </Box>{" "}
          {natural}
        </Typography>
      )}
      {(facts.length > 0 || (slips && slips.length > 0)) && (
        <Typography variant="caption" color="text.disabled" sx={{ textAlign: "right" }}>
          {spoken ? "Spoken · " : "Typed · "}
          {facts.join(" · ")}
          {slips && slips.length > 0 ? ` · ${slips.length} small slip${slips.length > 1 ? "s" : ""} saved quietly` : ""}
        </Typography>
      )}
    </Stack>
  );
}
