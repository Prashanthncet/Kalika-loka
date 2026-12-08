"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { motion } from "motion/react";
import { Eyebrow, Panel, Tag } from "@/components/ui";
import { label } from "@/lib/client";
import type { Focus } from "./types";

export type TopicKey = "free" | "my_day" | "college" | "career" | "hobbies" | "focus";
const TOPICS: { key: Exclude<TopicKey, "focus">; title: string; line: string }[] = [
  { key: "free", title: "Free talk", line: "Anything on your mind" },
  { key: "my_day", title: "My day", line: "Routine, meals, small moments" },
  { key: "college", title: "College life", line: "Classes, friends, exams" },
  { key: "career", title: "Career", line: "Jobs, interviews, plans" },
  { key: "hobbies", title: "Hobbies", line: "Sport, music, films, food" },
];

export type RecentTalk = { id: string; topicLabel: string; ended: boolean; createdAt: string; turns: number; stats: { words?: number; wpm?: number | null; fillers?: number } | null };

function TopicCard({ selected, title, line, onClick, index, accent }: { selected: boolean; title: string; line: string; onClick: () => void; index: number; accent?: React.ReactNode }) {
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
      <ButtonBase
        onClick={onClick}
        aria-pressed={selected}
        sx={{
          width: "100%",
          minHeight: 84,
          textAlign: "left",
          display: "block",
          p: 2,
          borderRadius: "18px",
          border: 1,
          borderColor: selected ? "primary.main" : "divider",
          bgcolor: selected ? "primaryContainer.main" : "background.paper",
          color: selected ? "primaryContainer.contrastText" : "text.primary",
          boxShadow: selected ? "inset 0 0 0 1px var(--mui-palette-primary-main)" : "none",
          transition: "all 180ms",
          "&:hover": { borderColor: "primary.main" },
          "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
        }}
      >
        <Typography sx={{ fontWeight: 750, letterSpacing: "-0.01em", color: "inherit" }}>{title}</Typography>
        <Typography variant="body2" sx={{ color: selected ? "inherit" : "text.secondary", opacity: selected ? 0.85 : 1 }}>
          {line}
        </Typography>
        {accent}
      </ButtonBase>
    </Box>
  );
}

export default function TalkSetup({
  topic,
  setTopic,
  length,
  setLength,
  level,
  focus,
  recent,
  starting,
  onStart,
}: {
  topic: TopicKey;
  setTopic: (t: TopicKey) => void;
  length: "short" | "normal";
  setLength: (l: "short" | "normal") => void;
  level: string;
  focus: Focus;
  recent: RecentTalk[];
  starting: boolean;
  onStart: () => void;
}) {
  return (
    <Stack spacing={3.5} sx={{ maxWidth: 900 }}>
      <Box>
        <Eyebrow color="text.secondary" sx={{ mb: 1.25 }}>
          1 · Pick a topic
        </Eyebrow>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(3, 1fr)" }, gap: 1.25 }}>
          {focus && (
            <Box sx={{ gridColumn: { xs: "1 / -1", md: "span 3" } }}>
              <TopicCard
                index={0}
                selected={topic === "focus"}
                onClick={() => setTopic("focus")}
                title={`Today's topic · ${focus.topic}`}
                line={`Built from your weakest area in the mistake book: ${focus.label.toLowerCase()} (${focus.open} open).`}
                accent={
                  <Box sx={{ mt: 1 }}>
                    <Tag tone={topic === "focus" ? "ink" : "accent"}>Today&apos;s focus</Tag>
                  </Box>
                }
              />
            </Box>
          )}
          {TOPICS.map((t, i) => (
            <TopicCard key={t.key} index={i + 1} selected={topic === t.key} onClick={() => setTopic(t.key)} title={t.title} line={t.line} />
          ))}
        </Box>
      </Box>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 2.5, sm: 5 }}>
        <Box>
          <Eyebrow color="text.secondary" sx={{ mb: 1.25 }}>
            2 · Reply length
          </Eyebrow>
          <ToggleButtonGroup exclusive value={length} onChange={(_, v) => v && setLength(v)} aria-label="Reply length" sx={{ "& .MuiToggleButton-root": { px: 2.5, minHeight: 44, textTransform: "none", fontWeight: 650 } }}>
            <ToggleButton value="short">Short</ToggleButton>
            <ToggleButton value="normal">Normal</ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <Box>
          <Eyebrow color="text.secondary" sx={{ mb: 1.25 }}>
            Your level
          </Eyebrow>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", minHeight: 44 }}>
            <Tag tone="ink">{label(level)}</Tag>
            <Typography variant="body2" color="text.secondary">
              from your profile
            </Typography>
          </Stack>
        </Box>
      </Stack>

      <Box>
        <Button variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={onStart} disabled={starting} sx={{ minHeight: 52, px: 4 }}>
          {starting ? "Starting…" : "Start talking"}
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25, maxWidth: 560 }}>
          The tutor runs on this computer, so each reply takes a little while. You get at most one correction per turn; smaller slips are saved quietly to your mistake book.
        </Typography>
      </Box>

      {recent.length > 0 && (
        <Panel tone="sand" pad={2.5}>
          <Eyebrow color="text.secondary" sx={{ mb: 1 }}>
            Recent conversations
          </Eyebrow>
          <Stack divider={<Box sx={{ height: "1px", bgcolor: "divider" }} />}>
            {recent.slice(0, 5).map((r) => (
              <Stack key={r.id} direction="row" spacing={2} sx={{ py: 1.25, justifyContent: "space-between", alignItems: "center" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 650 }} noWrap>
                    {r.topicLabel}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(r.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })} · {r.turns} turn{r.turns === 1 ? "" : "s"}
                    {r.stats?.words ? ` · ${r.stats.words} words` : ""}
                    {r.stats?.wpm ? ` · ${r.stats.wpm} wpm` : ""}
                  </Typography>
                </Box>
                <Tag tone={r.ended ? "sage" : "line"}>{r.ended ? "Reviewed" : "Unfinished"}</Tag>
              </Stack>
            ))}
          </Stack>
        </Panel>
      )}
    </Stack>
  );
}
