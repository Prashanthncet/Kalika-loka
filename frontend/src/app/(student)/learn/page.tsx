"use client";
import Link from "next/link";
import { useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import { Lift, Reveal } from "@/components/motion";
import { EmptyState, ErrorRetry, LoadingBlock, PageHeader, Tag } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { label, useApi } from "@/lib/client";

type L = { id: string; slug: string; title: string; level: string; topic: string; minutes: number; answered: number; correct: number; mastered: boolean };
const ORDER = ["beginner", "elementary", "intermediate", "advanced"];

export default function Page() {
  const { data, error, loading, reload } = useApi<{ lessons: L[] }>("/lessons");
  const [topic, setTopic] = useState<"all" | "communication" | "grammar">("all");
  const shown = data?.lessons.filter((l) => topic === "all" || (topic === "communication") === (l.topic === "Communication"));
  const mastered = data?.lessons.filter((l) => l.mastered).length ?? 0;
  return (
    <>
      <title>Lessons · Kalika Loka</title>
      <PageHeader art={<SectionArt name="learn" />}
        eyebrow="Lessons"
        title="Grammar, step"
        accent="by step."
        subtitle="Grammar and real-life communication. Mastery needs repeated correct answers."
        action={data && data.lessons.length > 0 ? <Tag tone="sage">{mastered} of {data.lessons.length} mastered</Tag> : undefined}
      />
      <ToggleButtonGroup exclusive value={topic} onChange={(_, v) => v && setTopic(v)} aria-label="Lesson topics" sx={{ mb: { xs: 3, md: 4 } }}>
        <ToggleButton value="all">All</ToggleButton>
        <ToggleButton value="communication">Communication</ToggleButton>
        <ToggleButton value="grammar">Grammar</ToggleButton>
      </ToggleButtonGroup>
      {loading && <LoadingBlock rows={4} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && data.lessons.length === 0 && <EmptyState title="No lessons yet." text="An educator has not published any lessons so far. Try Talk or the AI tutor meanwhile." />}
      {data &&
        ORDER.map((lv, n) => {
          const list = (shown ?? []).filter((l) => l.level === lv);
          if (!list.length) return null;
          return (
            <Box key={lv} component="section" sx={{ mb: { xs: 4.5, md: 6 } }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "baseline", pb: 1.5, mb: 2.5, borderBottom: 1, borderColor: "text.primary" }}>
                <Typography className="mono" sx={{ fontSize: 13, color: "primary.main" }}>
                  0{n + 1}
                </Typography>
                <Typography variant="h3" component="h2" sx={{ flex: 1 }}>
                  {label(lv)}
                </Typography>
                <Typography className="serif" sx={{ fontSize: 17, color: "text.secondary" }}>
                  {list.length} lesson{list.length === 1 ? "" : "s"}
                </Typography>
              </Stack>
              <Grid container spacing={2}>
                {list.map((l, i) => (
                  <Grid key={l.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <Reveal index={i}>
                      <Lift>
                        <Card
                          component={Link}
                          href={`/learn/${l.slug}`}
                          sx={{ display: "flex", flexDirection: "column", height: "100%", p: 2.5, textDecoration: "none", color: "text.primary", "&:hover": { boxShadow: "0 30px 60px -36px rgba(60,35,15,.55)", "& .arrow": { transform: "translate(3px,-3px)", color: "primary.main" } } }}
                        >
                          <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
                            <Tag>{l.topic}</Tag>
                            {l.mastered ? (
                              <Tag tone="sage">
                                <CheckRounded sx={{ fontSize: 15 }} /> Mastered
                              </Tag>
                            ) : (
                              <ArrowOutwardRounded className="arrow" sx={{ fontSize: 20, color: "text.disabled", transition: "transform 200ms, color 200ms" }} />
                            )}
                          </Stack>
                          <Typography sx={{ mt: 2, fontWeight: 750, fontSize: 19, letterSpacing: "-0.025em", lineHeight: 1.25 }}>{l.title}</Typography>
                          <Box sx={{ flex: 1, minHeight: 16 }} />
                          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1.5 }}>
                            <LinearProgress variant="determinate" value={l.mastered ? 100 : l.answered ? Math.min(95, (l.correct / Math.max(1, l.answered)) * 100) : 0} color={l.mastered ? "success" : "primary"} aria-label={`${l.title} progress`} sx={{ flex: 1, height: 4 }} />
                          </Stack>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            {l.minutes} min · {l.answered ? `${l.correct}/${l.answered} correct so far` : "Not started"}
                          </Typography>
                        </Card>
                      </Lift>
                    </Reveal>
                  </Grid>
                ))}
              </Grid>
            </Box>
          );
        })}
    </>
  );
}
