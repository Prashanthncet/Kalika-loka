"use client";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Empty, ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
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

function Stat({ title, value, sub }: { title: string; value: string | number; sub?: string }) {
  return (
    <Card sx={{ p: 2.5, height: "100%" }}>
      <Typography variant="overline" color="text.secondary">{title}</Typography>
      <Typography variant="h3" component="p">{value}</Typography>
      {sub && <Typography variant="body2" color="text.secondary">{sub}</Typography>}
    </Card>
  );
}

export default function Page() {
  const { data, error, loading, reload } = useApi<Summary>("/progress/summary");
  const max = Math.max(1, ...(data?.weekly.days.map((d) => d.count) ?? [1]));
  return (
    <>
      <title>Progress · English Tutor</title>
      <PageHeader title="Your progress" subtitle="Evidence from your practice, skill by skill." />
      {loading && <LoadingBlock rows={4} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={3}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h5" component="h2">This week</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>{data.weekly.activities} activities · about {data.weekly.estMinutes} min (estimate)</Typography>
            <Box role="img" aria-label="Activities per day this week" sx={{ display: "flex", alignItems: "flex-end", gap: { xs: 1, sm: 2 }, height: 120 }}>
              {data.weekly.days.map((d) => (
                <Stack key={d.day} sx={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                  <Box sx={{ width: "100%", maxWidth: 48, height: `${(d.count / max) * 80}%`, minHeight: d.count ? 6 : 2, borderRadius: 1, bgcolor: d.count ? "primary.main" : "divider" }} />
                  <Typography variant="caption" color="text.secondary">{new Date(d.day + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" })}</Typography>
                </Stack>
              ))}
            </Box>
          </Card>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 4 }}><Stat title="Grammar" value={`${data.skills.grammar.lessonsMastered}/${data.skills.grammar.lessonsTotal}`} sub={data.skills.grammar.recentAccuracy === null ? "lessons mastered" : `lessons mastered · ${data.skills.grammar.recentAccuracy}% correct (28 days)`} /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><Stat title="Speaking" value={data.skills.speaking.sessions} sub="turns practised" /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><Stat title="Writing" value={data.skills.writing.submissions} sub="texts reviewed" /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><Stat title="Vocabulary" value={data.skills.vocabulary.saved} sub={`${data.skills.vocabulary.wellKnown} well known`} /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><Stat title="Translation" value={data.skills.translation.translations} sub="sentences studied" /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><Stat title="Pronunciation" value={data.skills.pronunciation.practices} sub="practice rounds" /></Grid>
          </Grid>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h5" component="h2" gutterBottom>Mistakes to focus on</Typography>
            {data.repeatedMistakes.length === 0 ? (
              <Empty>No repeated mistakes yet. Keep practising with the AI Tutor.</Empty>
            ) : (
              <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                {data.repeatedMistakes.map((m) => <Chip key={m.category} label={`${label(m.category)} · ${m.count}`} />)}
              </Stack>
            )}
          </Card>
          <Typography variant="caption" color="text.secondary">{data.note}</Typography>
        </Stack>
      )}
    </>
  );
}
