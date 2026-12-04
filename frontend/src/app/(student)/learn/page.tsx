"use client";
import Link from "next/link";
import { useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import { Lift, Reveal } from "@/components/motion";
import { Empty, ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { label, useApi } from "@/lib/client";

type L = { id: string; slug: string; title: string; level: string; topic: string; minutes: number; answered: number; correct: number; mastered: boolean };
const ORDER = ["beginner", "elementary", "intermediate", "advanced"];

export default function Page() {
  const { data, error, loading, reload } = useApi<{ lessons: L[] }>("/lessons");
  const [topic, setTopic] = useState<"all" | "communication" | "grammar">("all");
  const shown = data?.lessons.filter((l) => topic === "all" || (topic === "communication") === (l.topic === "Communication"));
  return (
    <>
      <title>Lessons · English Tutor</title>
      <PageHeader title="Lessons" subtitle="Grammar and real-life communication. Mastery needs repeated correct answers." />
      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: "wrap" }} useFlexGap role="group" aria-label="Lesson topics">
        {([["all", "All"], ["communication", "Communication"], ["grammar", "Grammar"]] as const).map(([v, t]) => (
          <Chip key={v} label={t} onClick={() => setTopic(v)} color={topic === v ? "primary" : "default"} variant={topic === v ? "filled" : "outlined"} sx={{ height: 36, px: 0.5 }} />
        ))}
      </Stack>
      {loading && <LoadingBlock rows={4} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && data.lessons.length === 0 && <Empty>No lessons have been published yet.</Empty>}
      {data &&
        ORDER.map((lv) => {
          const list = (shown ?? []).filter((l) => l.level === lv);
          if (!list.length) return null;
          return (
            <Box key={lv} sx={{ mb: 4 }}>
              <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
                {label(lv)}
              </Typography>
              <Grid container spacing={2}>
                {list.map((l, i) => (
                  <Grid key={l.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <Reveal index={i}><Lift>
                    <Card sx={{ height: "100%" }}>
                      <CardActionArea component={Link} href={`/learn/${l.slug}`} sx={{ p: 2.5, height: "100%" }}>
                        <Stack spacing={1}>
                          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                            <Chip size="small" label={l.topic} />
                            {l.mastered && <CheckCircleOutlined color="success" aria-label="Mastered" />}
                          </Stack>
                          <Typography variant="h5" component="h3">
                            {l.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {l.minutes} min · {l.answered ? `${l.correct}/${l.answered} correct so far` : "Not started"}
                          </Typography>
                        </Stack>
                      </CardActionArea>
                    </Card>
                    </Lift></Reveal>
                  </Grid>
                ))}
              </Grid>
            </Box>
          );
        })}
    </>
  );
}
