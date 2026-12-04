"use client";
import Card from "@mui/material/Card";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { api, useApi } from "@/lib/client";

type Stats = { students: number; onboarded: number; lessons: number; scenarios: number; activeThisWeek: number; helpful: number; unhelpful: number; reports: number };
const FLAG_LABELS: Record<string, string> = { tutor: "AI tutor and speaking turns", translator: "Kannada translator", speech: "Speech recognition", writing: "Writing coach" };

export default function Page() {
  const stats = useApi<Stats>("/admin/stats");
  const flags = useApi<{ flags: Record<string, boolean> }>("/admin/flags");

  async function toggle(flag: string, enabled: boolean) {
    flags.setData(await api("/admin/flags", { method: "PUT", json: { flag, enabled } }));
  }

  const cards = stats.data && [
    ["Students", stats.data.students],
    ["Completed onboarding", stats.data.onboarded],
    ["Active this week", stats.data.activeThisWeek],
    ["Lessons", stats.data.lessons],
    ["Scenarios", stats.data.scenarios],
    ["Helpful / not helpful", `${stats.data.helpful} / ${stats.data.unhelpful}`],
    ["User reports", stats.data.reports],
  ] as const;

  return (
    <>
      <title>Overview · Admin</title>
      <PageHeader title="Overview" />
      {stats.loading && <LoadingBlock />}
      {stats.error && <ErrorRetry error={stats.error} onRetry={stats.reload} />}
      <Grid container spacing={2}>
        {cards?.map(([l, v]) => (
          <Grid key={l} size={{ xs: 6, md: 3 }}>
            <Card sx={{ p: 2.5, height: "100%" }}>
              <Typography variant="h3" component="p">{v}</Typography>
              <Typography color="text.secondary">{l}</Typography>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Typography variant="h4" component="h2" sx={{ mt: 5, mb: 1 }}>Feature switches</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>Turn off an expensive AI feature for all students instantly.</Typography>
      {flags.error && <ErrorRetry error={flags.error} onRetry={flags.reload} />}
      <Card sx={{ p: 2.5 }}>
        <Stack>
          {flags.data && Object.entries(flags.data.flags).map(([k, v]) => (
            <FormControlLabel key={k} control={<Switch checked={v} onChange={(e) => toggle(k, e.target.checked)} />} label={FLAG_LABELS[k] ?? k} />
          ))}
        </Stack>
      </Card>
    </>
  );
}
