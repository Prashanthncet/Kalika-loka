"use client";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AutoStoriesOutlined from "@mui/icons-material/AutoStoriesOutlined";
import { motion } from "motion/react";
import { Tag } from "@/components/ui";
import { fmtDate, KIND_LABEL, type LibDoc, readMinutes } from "./types";

const SPINES = ["primary.main", "sage.main", "espresso", "info.main", "warning.main"];
const spineFor = (id: string) => SPINES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % SPINES.length];

/** A document on the shelf: paper card with a coloured book spine, title, size, date and state. */
export default function DocCard({ doc, index = 0, onRetry }: { doc: LibDoc; index?: number; onRetry?: (id: string) => void }) {
  const pct = doc.progress.total ? Math.round((doc.progress.done / doc.progress.total) * 100) : 0;
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      sx={{ height: "100%" }}
    >
      <Card
        component={Link}
        href={`/library/${doc.id}`}
        sx={{
          display: "flex",
          height: "100%",
          minHeight: 188,
          textDecoration: "none",
          color: "text.primary",
          bgcolor: "paperRaised",
          "&:hover": { boxShadow: "0 30px 60px -36px rgba(60,35,15,.55)" },
          "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
        }}
      >
        {/* spine */}
        <Box sx={{ width: 14, flexShrink: 0, bgcolor: spineFor(doc.id), position: "relative", "&::after": { content: '""', position: "absolute", inset: "0 3px 0 auto", width: "1px", bgcolor: "rgba(255,255,255,.35)" } }} />
        <Stack spacing={1.25} sx={{ p: 2.25, flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.disabled" }}>
            <AutoStoriesOutlined sx={{ fontSize: 16 }} />
            <Typography variant="overline" sx={{ lineHeight: 1.4 }}>
              {KIND_LABEL[doc.kind]}
            </Typography>
          </Stack>
          <Typography sx={{ fontWeight: 750, fontSize: 18, letterSpacing: "-0.02em", lineHeight: 1.25, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}>
            {doc.title}
          </Typography>
          <Typography className="serif" sx={{ color: "text.secondary", fontSize: 15.5 }}>
            {doc.pages ? `${doc.pages} page${doc.pages === 1 ? "" : "s"} · ` : ""}
            {doc.words.toLocaleString("en-IN")} words · {readMinutes(doc.words)} min read
          </Typography>
          <Box sx={{ flex: 1 }} />
          {doc.status === "processing" && (
            <Box role="status" aria-label={`Preparing ${pct}%`}>
              <Typography variant="caption" color="text.secondary">
                Preparing for questions{doc.progress.total ? ` · ${doc.progress.done}/${doc.progress.total} passages` : "…"}
              </Typography>
              <LinearProgress variant={doc.progress.total ? "determinate" : "indeterminate"} value={pct} sx={{ mt: 0.5, height: 5, borderRadius: 4 }} />
            </Box>
          )}
          {doc.status === "failed" && (
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography variant="caption" color="error.main" sx={{ minWidth: 0 }}>
                Not ready for questions
              </Typography>
              {onRetry && (
                <Button
                  size="small"
                  onClick={(e) => {
                    e.preventDefault();
                    onRetry(doc.id);
                  }}
                >
                  Try again
                </Button>
              )}
            </Stack>
          )}
          <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: "wrap", alignItems: "center" }}>
            {doc.chapterReady ? <Tag tone="sage">Chapter ready</Tag> : doc.chapterBlocks.length ? <Tag tone="accent">Chapter {doc.chapterBlocks.length}/4</Tag> : null}
            {doc.lastQuiz && (
              <Tag>
                Quiz {doc.lastQuiz.score}/{doc.lastQuiz.total}
              </Tag>
            )}
            <Typography variant="caption" color="text.disabled" sx={{ ml: "auto" }}>
              {fmtDate(doc.createdAt)}
            </Typography>
          </Stack>
        </Stack>
      </Card>
    </Box>
  );
}
