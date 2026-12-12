"use client";
import Link from "next/link";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Empty, ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel, Stat, Tag } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { label, useApi } from "@/lib/client";

type Summary = {
  weekly: { days: { day: string; count: number }[]; activities: number; estMinutes: number };
  skills: {
    grammar: { lessonsMastered: number; lessonsTotal: number; recentAccuracy: number | null; answers: number };
    speaking: { sessions: number };
    writing: { submissions: number };
    vocabulary: { saved: number; wellKnown: number };
    translation: { translations: number };
    pronunciation: { practices: number };
  };
  repeatedMistakes: { category: string; count: number }[];
  note: string;
};

export default function Page() {
  const { data, error, loading, reload } = useApi<Summary>("/progress/summary");
  const max = Math.max(1, ...(data?.weekly.days.map((d) => d.count) ?? [1]));
  const skills = data && [
    { label: "Grammar", value: `${data.skills.grammar.lessonsMastered}/${data.skills.grammar.lessonsTotal}`, hint: data.skills.grammar.recentAccuracy === null ? "lessons mastered" : `lessons mastered · ${data.skills.grammar.recentAccuracy}% correct (28 days)` },
    { label: "Speaking", value: data.skills.speaking.sessions, hint: "turns practised" },
    { label: "Writing", value: data.skills.writing.submissions, hint: "texts reviewed" },
    { label: "Vocabulary", value: data.skills.vocabulary.saved, hint: `${data.skills.vocabulary.wellKnown} well known` },
    { label: "Translation", value: data.skills.translation.translations, hint: "sentences studied" },
    { label: "Pronunciation", value: data.skills.pronunciation.practices, hint: "practice rounds" },
  ];
  return (
    <>
      <title>Progress · Kalika Loka</title>
      <PageHeader art={<SectionArt name="progress" />} eyebrow="Progress" title="Evidence," accent="not guesses." subtitle="What your practice shows, skill by skill." />
      {loading && <LoadingBlock rows={4} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && skills && (
        <Stack spacing={{ xs: 3, md: 4 }}>
          <Panel pad={3.5}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" }, mb: 3 }}>
              <Box>
                <Eyebrow>This week</Eyebrow>
                <Typography sx={{ mt: 0.5, fontSize: { xs: 26, md: 32 }, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.1 }}>
                  {data.weekly.activities} activities{" "}
                  <Box component="span" className="serif" sx={{ color: "primary.main" }}>
                    · about {data.weekly.estMinutes} min
                  </Box>
                </Typography>
              </Box>
              <Typography variant="caption" color="text.disabled">
                Minutes are an estimate
              </Typography>
            </Stack>
            <Box role="img" aria-label="Activities per day this week" sx={{ position: "relative", display: "flex", alignItems: "flex-end", gap: { xs: 1, sm: 2 }, height: 150 }}>
              {data.weekly.activities === 0 && (
                <Typography className="serif" sx={{ position: "absolute", inset: 0, bottom: 28, display: "grid", placeItems: "center", fontSize: { xs: 19, md: 22 }, color: "text.disabled", textAlign: "center", px: 2 }}>
                  No practice yet this week. One lesson starts the chart.
                </Typography>
              )}
              {data.weekly.days.map((d, i) => {
                const isToday = i === data.weekly.days.length - 1;
                return (
                  <Stack key={d.day} spacing={0.75} sx={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                    {d.count > 0 && (
                      <Typography className="mono" sx={{ fontSize: 11.5, color: "text.secondary" }}>
                        {d.count}
                      </Typography>
                    )}
                    <Box
                      component={motion.div}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.6, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      sx={{ width: "100%", maxWidth: 44, height: `${(d.count / max) * 72}%`, minHeight: d.count ? 8 : 3, transformOrigin: "bottom", borderRadius: "10px 10px 4px 4px", bgcolor: d.count ? (isToday ? "primary.main" : "ink") : "divider" }}
                    />
                    <Typography variant="caption" sx={{ color: isToday ? "primary.main" : "text.secondary", fontWeight: isToday ? 700 : 500 }}>
                      {new Date(d.day + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" })}
                    </Typography>
                  </Stack>
                );
              })}
            </Box>
          </Panel>

          <Box>
            <Eyebrow>Skills</Eyebrow>
            <Grid container sx={{ mt: 1.5, borderTop: 1, borderColor: "text.primary" }}>
              {skills.map((s, i) => (
                <Grid
                  key={s.label}
                  size={{ xs: 6, md: 4 }}
                  sx={{ py: 2.5, pr: 2, pl: { xs: i % 2 ? 2 : 0, md: i % 3 ? 2.5 : 0 }, borderBottom: 1, borderColor: "divider", borderLeft: { xs: i % 2 ? "1px solid" : "none", md: i % 3 ? "1px solid" : "none" }, borderLeftColor: "divider !important" }}
                >
                  <Stat value={s.value} label={s.label} hint={s.hint} />
                </Grid>
              ))}
            </Grid>
          </Box>

          <Panel>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 2 }}>
              <Box>
                <Eyebrow>Focus areas</Eyebrow>
                <Typography variant="h4" component="h2" sx={{ mt: 0.5 }}>
                  Mistakes that keep coming back
                </Typography>
              </Box>
              <Button component={Link} href="/mistakes" variant="outlined" endIcon={<ArrowForwardRounded />} sx={{ alignSelf: { xs: "flex-start", sm: "center" } }}>
                Mistake book
              </Button>
            </Stack>
            {data.repeatedMistakes.length === 0 ? (
              <Empty>No repeated mistakes yet. Keep practising with the AI tutor.</Empty>
            ) : (
              <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                {data.repeatedMistakes.map((m) => (
                  <Tag key={m.category} tone="accent" sx={{ height: 32, fontSize: 13.5 }}>
                    {label(m.category)} <Box component="span" className="mono" sx={{ opacity: 0.7 }}>×{m.count}</Box>
                  </Tag>
                ))}
              </Stack>
            )}
          </Panel>
          <Typography variant="caption" color="text.secondary">
            {data.note}
          </Typography>
        </Stack>
      )}
    </>
  );
}
