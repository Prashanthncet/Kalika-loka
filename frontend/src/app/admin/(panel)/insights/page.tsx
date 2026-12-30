"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import DownloadRounded from "@mui/icons-material/DownloadRounded";
import GridOnOutlined from "@mui/icons-material/GridOnOutlined";
import DataObjectOutlined from "@mui/icons-material/DataObjectOutlined";
import PrintOutlined from "@mui/icons-material/PrintOutlined";
import { LineChart } from "@mui/x-charts/LineChart";
import { BarChart } from "@mui/x-charts/BarChart";
import { PieChart } from "@mui/x-charts/PieChart";
import { ErrorRetry, LoadingBlock, PageHeader, Panel, Stat, Tag } from "@/components/ui";
import { label, useApi } from "@/lib/client";
import { useViz } from "@/components/charts/palette";

type Analytics = {
  kpi: Record<string, number>;
  activityByDay: { day: string; count: number }[];
  newStudentsByDay: { day: string; count: number }[];
  activityByType: { type: string; count: number }[];
  studentsByLevel: { level: string; count: number }[];
  studentsByGoal: { goal: string; count: number }[];
  studentsByLanguage: { lang: string; count: number }[];
  feedback: { helpful: number; unhelpful: number; reports: number };
  mistakesByCategory: { category: string; count: number }[];
  providerHealth: { provider: string; calls: number; errors: number; errRate: number; avgLatency: number }[];
  lessonsByLevel: { level: string; count: number }[];
  scenariosByCategory: { category: string; count: number }[];
  generatedAt: string;
};

const LANG = { kn: "Kannada", te: "Telugu", hi: "Hindi", en: "English" } as const;
const GOAL = { college: "College", interview: "Interview", placement: "Placement", daily_conversation: "Daily talk", presentations: "Presentations" } as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const shortDay = (iso: string) => { const d = new Date(iso + "T00:00:00Z"); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }); };

/* ---- downloads: a CSV (opens in Excel) and the raw JSON, built in the browser ---- */
const csvCell = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csvSection = (title: string, headers: string[], rows: (string | number)[][]) => [title, headers.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");
function buildCsv(d: Analytics): string {
  return [
    csvSection("KPIs", ["metric", "value"], Object.entries(d.kpi).map(([k, v]) => [k, v])),
    csvSection("Practice by day", ["day", "activities"], d.activityByDay.map((r) => [r.day, r.count])),
    csvSection("New students by day", ["day", "students"], d.newStudentsByDay.map((r) => [r.day, r.count])),
    csvSection("Activity by type", ["type", "count"], d.activityByType.map((r) => [r.type, r.count])),
    csvSection("Students by level", ["level", "count"], d.studentsByLevel.map((r) => [r.level, r.count])),
    csvSection("Students by goal", ["goal", "count"], d.studentsByGoal.map((r) => [r.goal, r.count])),
    csvSection("Students by language", ["language", "count"], d.studentsByLanguage.map((r) => [r.lang, r.count])),
    csvSection("Feedback", ["kind", "count"], [["helpful", d.feedback.helpful], ["unhelpful", d.feedback.unhelpful], ["reports", d.feedback.reports]]),
    csvSection("Mistakes by category", ["category", "count"], d.mistakesByCategory.map((r) => [r.category, r.count])),
    csvSection("Provider health", ["provider", "calls", "errors", "error_rate_pct", "avg_latency_ms"], d.providerHealth.map((r) => [r.provider, r.calls, r.errors, r.errRate, r.avgLatency])),
    csvSection("Lessons by level", ["level", "count"], d.lessonsByLevel.map((r) => [r.level, r.count])),
    csvSection("Scenarios by category", ["category", "count"], d.scenariosByCategory.map((r) => [r.category, r.count])),
  ].join("\n\n");
}
function saveFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** A titled chart panel. */
function ChartCard({ title, hint, children, span = { xs: 12, lg: 6 } }: { title: string; hint?: string; children: React.ReactNode; span?: object }) {
  return (
    <Grid size={span}>
      <Panel sx={{ height: "100%" }}>
        <Typography sx={{ fontWeight: 750, letterSpacing: "-0.01em", fontSize: 18 }}>{title}</Typography>
        {hint && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, mb: 1 }}>
            {hint}
          </Typography>
        )}
        <Box sx={{ mt: hint ? 0 : 1 }}>{children}</Box>
      </Panel>
    </Grid>
  );
}

export default function Page() {
  const q = useApi<Analytics>("/admin/analytics");
  const theme = useTheme();
  const viz = useViz();
  const [dl, setDl] = useState<HTMLElement | null>(null);
  const brown = theme.palette.primary.main;
  const ink = theme.palette.text.secondary;

  if (q.loading && !q.data) return (<><title>Insights · Admin</title><PageHeader eyebrow="Admin · Insights" title="Everything" accent="in charts." subtitle="Loading analytics…" /><LoadingBlock rows={6} /></>);
  if (q.error) return (<><title>Insights · Admin</title><PageHeader eyebrow="Admin · Insights" title="Everything" accent="in charts." /><ErrorRetry error={q.error} onRetry={q.reload} /></>);
  const d = q.data!;
  const k = d.kpi;
  const stamp = d.generatedAt.slice(0, 10);

  const kpis: [string, React.ReactNode, string][] = [
    ["Students", k.students, "all learners"],
    ["Active today", k.activeToday, "practised today"],
    ["Active this week", k.activeWeek, "last 7 days"],
    ["Onboarded", `${k.onboardRate}%`, `${k.onboarded} of ${k.students}`],
    ["Activities", k.totalActivities, "all practice logged"],
    ["Tutor chats", k.tutorSessions, ""],
    ["Role-plays", k.speakingSessions, ""],
    ["Translations", k.translations, ""],
    ["Lessons", k.lessons, "published"],
    ["Scenarios", k.scenarios, ""],
    ["Words", k.words, "flashcard pool"],
    ["Mistakes fixed", `${k.mistakesMastered}/${k.mistakesOpen + k.mistakesMastered}`, "mastered / total"],
  ];

  const axisText = { tick: { fill: ink }, label: { fill: ink } };

  return (
    <>
      <title>Insights · Admin</title>
      <PageHeader
        eyebrow="Admin · Insights"
        title="Everything"
        accent="in charts."
        subtitle="Live analytics across every learner, lesson and AI call on this installation."
        action={
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Tag tone="sage">Updated {new Date(d.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Tag>
            <Button variant="contained" size="small" startIcon={<DownloadRounded />} onClick={(e) => setDl(e.currentTarget)} aria-haspopup="menu">
              Download
            </Button>
            <Menu anchorEl={dl} open={!!dl} onClose={() => setDl(null)}>
              <MenuItem
                onClick={() => {
                  saveFile(`akshara-insights-${stamp}.csv`, buildCsv(d), "text/csv;charset=utf-8");
                  setDl(null);
                }}
              >
                <ListItemIcon>
                  <GridOnOutlined fontSize="small" />
                </ListItemIcon>
                Data for Excel (CSV)
              </MenuItem>
              <MenuItem
                onClick={() => {
                  saveFile(`akshara-insights-${stamp}.json`, JSON.stringify(d, null, 2), "application/json");
                  setDl(null);
                }}
              >
                <ListItemIcon>
                  <DataObjectOutlined fontSize="small" />
                </ListItemIcon>
                Raw data (JSON)
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setDl(null);
                  setTimeout(() => window.print(), 50);
                }}
              >
                <ListItemIcon>
                  <PrintOutlined fontSize="small" />
                </ListItemIcon>
                Print / Save as PDF
              </MenuItem>
            </Menu>
          </Stack>
        }
      />

      {/* KPI strip */}
      <Grid container sx={{ borderTop: 1, borderColor: "text.primary", mb: { xs: 4, md: 6 } }}>
        {kpis.map(([l, v, hint], i) => (
          <Grid key={l} size={{ xs: 6, sm: 4, md: 3 }} sx={{ py: 2.5, pr: 2, pl: { xs: i % 2 ? 2 : 0, sm: i % 3 ? 2 : 0, md: i % 4 ? 2.5 : 0 }, borderBottom: 1, borderColor: "divider", borderLeft: { xs: i % 2 ? "1px solid" : 0, sm: i % 3 ? "1px solid" : 0, md: i % 4 ? "1px solid" : 0 }, borderLeftColor: "divider !important" }}>
            <Stat value={v} label={l} hint={hint || undefined} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        {/* Activity over time */}
        <ChartCard title="Practice over time" hint="Learning actions logged each day (last 30 days)" span={{ xs: 12, lg: 8 }}>
          <LineChart
            height={300}
            hideLegend
            xAxis={[{ data: d.activityByDay.map((r) => r.day), scaleType: "point", valueFormatter: (v: string) => shortDay(v), tickLabelStyle: { fill: ink } }]}
            yAxis={[{ width: 44, tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.activityByDay.map((r) => r.count), area: true, color: brown, label: "Activities", showMark: false, curve: "monotoneX" }]}
            grid={{ horizontal: true }}
            margin={{ left: 8, right: 16, top: 16, bottom: 24 }}
          />
        </ChartCard>

        {/* Students by language (categorical donut) */}
        <ChartCard title="Help language" hint="First language each learner chose" span={{ xs: 12, lg: 4 }}>
          <PieChart
            height={300}
            series={[{
              innerRadius: 58,
              outerRadius: 108,
              paddingAngle: 2,
              cornerRadius: 4,
              data: d.studentsByLanguage.map((r, i) => ({ id: i, value: r.count, label: LANG[r.lang as keyof typeof LANG] ?? r.lang, color: viz.categorical[i % viz.categorical.length] })),
            }]}
          />
        </ChartCard>

        {/* New students */}
        <ChartCard title="New learners" hint="Students who joined each day (last 30 days)">
          <LineChart
            height={260}
            hideLegend
            xAxis={[{ data: d.newStudentsByDay.map((r) => r.day), scaleType: "point", valueFormatter: (v: string) => shortDay(v), tickLabelStyle: { fill: ink } }]}
            yAxis={[{ width: 40, tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.newStudentsByDay.map((r) => r.count), area: true, color: viz.categorical[0], label: "New students", showMark: false, curve: "monotoneX" }]}
            grid={{ horizontal: true }}
            margin={{ left: 8, right: 16, top: 16, bottom: 24 }}
          />
        </ChartCard>

        {/* Activity by type (single-hue magnitude, sorted) */}
        <ChartCard title="How learners practise" hint="Every logged action, by kind">
          <BarChart
            height={Math.max(260, d.activityByType.length * 30)}
            hideLegend
            layout="horizontal"
            yAxis={[{ scaleType: "band", data: d.activityByType.map((r) => label(r.type)), width: 112, tickLabelStyle: { fill: ink } }]}
            xAxis={[{ tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.activityByType.map((r) => r.count), color: brown, label: "Actions" }]}
            borderRadius={6}
            grid={{ vertical: true }}
            margin={{ left: 8, right: 16, top: 8, bottom: 24 }}
          />
        </ChartCard>

        {/* Students by level */}
        <ChartCard title="Learners by level" hint="Self-declared starting level">
          <BarChart
            height={260}
            hideLegend
            xAxis={[{ scaleType: "band", data: d.studentsByLevel.map((r) => cap(r.level)), tickLabelStyle: { fill: ink } }]}
            yAxis={[{ width: 40, tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.studentsByLevel.map((r) => r.count), color: brown, label: "Students" }]}
            borderRadius={6}
            grid={{ horizontal: true }}
            margin={{ left: 8, right: 16, top: 16, bottom: 24 }}
          />
        </ChartCard>

        {/* Students by goal */}
        <ChartCard title="Why they're learning" hint="Each learner's main goal">
          <BarChart
            height={260}
            hideLegend
            layout="horizontal"
            yAxis={[{ scaleType: "band", data: d.studentsByGoal.map((r) => GOAL[r.goal as keyof typeof GOAL] ?? r.goal), width: 104, tickLabelStyle: { fill: ink } }]}
            xAxis={[{ tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.studentsByGoal.map((r) => r.count), color: brown, label: "Students" }]}
            borderRadius={6}
            grid={{ vertical: true }}
            margin={{ left: 8, right: 16, top: 8, bottom: 24 }}
          />
        </ChartCard>

        {/* Feedback (status donut) */}
        <ChartCard title="Feedback on AI" hint="Thumbs on tutor and correction output">
          <PieChart
            height={260}
            series={[{
              innerRadius: 54,
              outerRadius: 104,
              paddingAngle: 2,
              cornerRadius: 4,
              data: [
                { id: 0, value: d.feedback.helpful, label: "Helpful", color: viz.good },
                { id: 1, value: d.feedback.unhelpful, label: "Not helpful", color: viz.critical },
                { id: 2, value: d.feedback.reports, label: "Reports", color: viz.warning },
              ].filter((x) => x.value > 0),
            }]}
          />
        </ChartCard>

        {/* Mistakes by category */}
        <ChartCard title="Common mistakes" hint="Top error categories across all learners">
          <BarChart
            height={Math.max(260, d.mistakesByCategory.length * 32)}
            hideLegend
            layout="horizontal"
            yAxis={[{ scaleType: "band", data: d.mistakesByCategory.map((r) => label(r.category)), width: 118, tickLabelStyle: { fill: ink } }]}
            xAxis={[{ tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.mistakesByCategory.map((r) => r.count), color: viz.categorical[4], label: "Mistakes" }]}
            borderRadius={6}
            grid={{ vertical: true }}
            margin={{ left: 8, right: 16, top: 8, bottom: 24 }}
          />
        </ChartCard>

        {/* Content: lessons by level + scenarios by category */}
        <ChartCard title="Lessons by level" hint="Published grammar lessons">
          <BarChart
            height={240}
            hideLegend
            xAxis={[{ scaleType: "band", data: d.lessonsByLevel.map((r) => cap(r.level)), tickLabelStyle: { fill: ink } }]}
            yAxis={[{ width: 40, tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.lessonsByLevel.map((r) => r.count), color: viz.categorical[2], label: "Lessons" }]}
            borderRadius={6}
            grid={{ horizontal: true }}
            margin={{ left: 8, right: 16, top: 16, bottom: 24 }}
          />
        </ChartCard>

        <ChartCard title="Role-plays by category" hint="Speaking scenarios on offer">
          <BarChart
            height={Math.max(240, d.scenariosByCategory.length * 30)}
            hideLegend
            layout="horizontal"
            yAxis={[{ scaleType: "band", data: d.scenariosByCategory.map((r) => cap(r.category)), width: 100, tickLabelStyle: { fill: ink } }]}
            xAxis={[{ tickLabelStyle: { fill: ink } }]}
            series={[{ data: d.scenariosByCategory.map((r) => r.count), color: viz.categorical[6], label: "Scenarios" }]}
            borderRadius={6}
            grid={{ vertical: true }}
            margin={{ left: 8, right: 16, top: 8, bottom: 24 }}
          />
        </ChartCard>

        {/* Provider health table + calls chart */}
        <ChartCard title="AI provider health" hint="Calls, error rate and average latency (last 30 days)" span={{ xs: 12 }}>
          {d.providerHealth.length === 0 ? (
            <Typography color="text.secondary" sx={{ py: 3 }}>
              No AI calls recorded yet.
            </Typography>
          ) : (
            <Stack spacing={2}>
              <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& th,& td": { textAlign: "left", py: 1, borderBottom: 1, borderColor: "divider", fontSize: 14.5 }, "& th": { color: "text.secondary", fontWeight: 600 } }}>
                <Box component="thead">
                  <Box component="tr">
                    <Box component="th">Provider</Box>
                    <Box component="th">Calls</Box>
                    <Box component="th">Error rate</Box>
                    <Box component="th">Avg latency</Box>
                  </Box>
                </Box>
                <Box component="tbody">
                  {d.providerHealth.map((p) => (
                    <Box component="tr" key={p.provider}>
                      <Box component="td" sx={{ fontWeight: 650 }}>{p.provider}</Box>
                      <Box component="td">{p.calls.toLocaleString()}</Box>
                      <Box component="td" sx={{ color: p.errRate > 10 ? viz.critical : p.errRate > 0 ? viz.warning : viz.good, fontWeight: 650 }}>{p.errRate}%</Box>
                      <Box component="td">{p.avgLatency.toLocaleString()} ms</Box>
                    </Box>
                  ))}
                </Box>
              </Box>
              <BarChart
                height={Math.max(180, d.providerHealth.length * 44)}
                hideLegend
                layout="horizontal"
                yAxis={[{ scaleType: "band", data: d.providerHealth.map((p) => p.provider), width: 110, tickLabelStyle: { fill: ink } }]}
                xAxis={[{ tickLabelStyle: { fill: ink } }]}
                series={[{ data: d.providerHealth.map((p) => p.avgLatency), color: brown, label: "Avg latency (ms)" }]}
                borderRadius={6}
                grid={{ vertical: true }}
                margin={{ left: 8, right: 16, top: 8, bottom: 24 }}
              />
            </Stack>
          )}
        </ChartCard>
      </Grid>
    </>
  );
}
