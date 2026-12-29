"use client";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel, Stat, Tag, Title } from "@/components/ui";
import { api, label, useApi } from "@/lib/client";

type Stats = { students: number; onboarded: number; lessons: number; scenarios: number; activeThisWeek: number; helpful: number; unhelpful: number; reports: number };

/** Friendly names for known flags; any new flag from the API still shows (with its key as the name). */
const FLAG_LABELS: Record<string, { title: string; text: string }> = {
  tutor: { title: "AI tutor and speaking turns", text: "Tutor chat, role-play and talk replies from the language model." },
  translator: { title: "Kannada translator", text: "Kannada to English lessons and English to Kannada checks." },
  speech: { title: "Speech recognition", text: "Turning recorded answers into text on the server." },
  writing: { title: "Writing coach", text: "Feedback on paragraphs and the step-by-step coach." },
  classroom: { title: "AI classroom", text: "AI teacher and classmates teaching any topic." },
  library: { title: "Library", text: "Students' notes and PDFs turned into a living book." },
};

export default function Page() {
  const stats = useApi<Stats>("/admin/stats");
  const flags = useApi<{ flags: Record<string, boolean> }>("/admin/flags");

  async function toggle(flag: string, enabled: boolean) {
    flags.setData(await api("/admin/flags", { method: "PUT", json: { flag, enabled } }));
  }

  const cards = stats.data && [
    ["Students", stats.data.students, ""],
    ["Completed onboarding", stats.data.onboarded, ""],
    ["Active this week", stats.data.activeThisWeek, ""],
    ["Lessons", stats.data.lessons, ""],
    ["Scenarios", stats.data.scenarios, ""],
    ["Helpful / not helpful", `${stats.data.helpful} / ${stats.data.unhelpful}`, "thumbs on AI output"],
    ["User reports", stats.data.reports, ""],
  ] as const;
  const entries = flags.data ? Object.entries(flags.data.flags) : [];
  const off = entries.filter(([, v]) => !v).length;

  return (
    <>
      <title>Overview · Admin</title>
      <PageHeader eyebrow="Admin · Overview" title="Akshara Loka" accent="at a glance." subtitle="Usage across all learners on this installation." />
      {stats.loading && <LoadingBlock />}
      {stats.error && <ErrorRetry error={stats.error} onRetry={stats.reload} />}
      {cards && (
        <Grid container sx={{ borderTop: 1, borderColor: "text.primary" }}>
          {cards.map(([l, v, hint], i) => (
            <Grid
              key={l}
              size={{ xs: 6, md: 3 }}
              sx={{ py: 2.75, pr: 2, pl: { xs: i % 2 ? 2 : 0, md: i % 4 ? 2.5 : 0 }, borderBottom: 1, borderColor: "divider", borderLeft: { xs: i % 2 ? "1px solid" : "none", md: i % 4 ? "1px solid" : "none" }, borderLeftColor: "divider !important" }}
            >
              <Stat value={v} label={l} hint={hint || undefined} />
            </Grid>
          ))}
        </Grid>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: { xs: 5, md: 7 }, mb: 2.5, justifyContent: "space-between", alignItems: { sm: "flex-end" } }}>
        <Box>
          <Eyebrow>Kill switches</Eyebrow>
          <Title variant="h3" component="h2" accent="switches" sx={{ mt: 0.75 }}>
            Feature
          </Title>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Turn off an expensive AI feature for all students instantly.
          </Typography>
        </Box>
        {flags.data && <Tag tone={off ? "accent" : "sage"}>{off ? `${off} turned off` : "All features on"}</Tag>}
      </Stack>
      {flags.error && <ErrorRetry error={flags.error} onRetry={flags.reload} />}
      {flags.loading && !flags.data && <LoadingBlock rows={2} />}
      {flags.data && (
        <Panel pad={1}>
          {entries.map(([k, v], i) => (
            <Box
              key={k}
              component="label"
              sx={{ display: "flex", alignItems: "center", gap: 2, px: { xs: 1.5, sm: 2 }, py: 1.75, cursor: "pointer", borderTop: i ? 1 : 0, borderColor: "divider" }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, letterSpacing: "-0.01em" }}>{FLAG_LABELS[k]?.title ?? label(k)}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {FLAG_LABELS[k]?.text ?? `Feature flag "${k}".`}
                </Typography>
              </Box>
              <Typography className="serif" sx={{ fontSize: 16, color: v ? "sage.main" : "text.disabled", display: { xs: "none", sm: "block" } }}>
                {v ? "on" : "off"}
              </Typography>
              <Switch checked={v} onChange={(e) => toggle(k, e.target.checked)} slotProps={{ input: { "aria-label": FLAG_LABELS[k]?.title ?? k } }} />
            </Box>
          ))}
        </Panel>
      )}
    </>
  );
}
