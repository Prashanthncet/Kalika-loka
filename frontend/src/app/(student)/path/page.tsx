"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Reveal } from "@/components/motion";
import { ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel, Tag, Title } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import CalendarPanel from "@/components/path/CalendarPanel";
import CefrCard from "@/components/path/CefrCard";
import MasteryMap from "@/components/path/MasteryMap";
import PlanSection, { PlanBuilder } from "@/components/path/PlanSection";
import { CEFR_INFO, type Overview } from "@/components/path/cefr";
import { api, label, useApi } from "@/lib/client";

export default function Page() {
  const { data, error, loading, reload, setData } = useApi<Overview>("/path");
  const [building, setBuilding] = useState(false);
  const [applying, setApplying] = useState(false);

  async function applyLevel() {
    if (!data?.placement) return;
    setApplying(true);
    try {
      const r = await api<{ level: string }>("/path/level", { method: "POST", json: { cefr: data.placement.result.cefr } });
      setData({ ...data, user: { ...data.user, level: r.level } });
      void reload();
    } finally {
      setApplying(false);
    }
  }

  const kannada = data?.user.supportLanguage === "kn";
  const showBuilder = data && (!data.plan || building);
  const basis = data?.placement ? `your level test (${data.placement.result.cefr})` : `your profile level (${label(data?.user.level ?? "beginner")})`;

  return (
    <>
      <title>My path · Kalika Loka</title>
      <PageHeader art={<SectionArt name="path" />} eyebrow="My path" title="Your" accent="path" subtitle="Find your level, follow a plan made for your goal, and watch the map fill in as you master each topic." />
      {loading && !data && <LoadingBlock rows={3} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={{ xs: 2.5, md: 3 }}>
          {!data.placement && (
            <Reveal>
              <Panel tone="espresso" pad={4.5} sx={{ minHeight: { md: 300 } }}>
                <Box aria-hidden sx={{ position: "absolute", right: { xs: -90, md: 40 }, top: { xs: -70, md: "50%" }, transform: { md: "translateY(-50%)" }, width: { xs: 220, md: 260 }, height: { xs: 220, md: 260 } }}>
                  {[0, 1, 2].map((i) => (
                    <Box key={i} component={motion.div} animate={{ scale: [1, 1.06, 1], opacity: [0.35, 0.6, 0.35] }} transition={{ duration: 4, repeat: Infinity, delay: i * 0.8 }} sx={{ position: "absolute", inset: i * 34, borderRadius: "50%", border: "1px solid rgba(226,147,88,.45)" }} />
                  ))}
                  <Typography className="serif" sx={{ position: "absolute", inset: 0, display: { xs: "none", md: "grid" }, placeItems: "center", fontSize: 64, color: "#e29358 !important" }}>
                    A1–C1
                  </Typography>
                </Box>
                <Stack spacing={2} sx={{ position: "relative", maxWidth: 560 }}>
                  <Eyebrow color="#e29358">12-minute level test</Eyebrow>
                  <Title variant="h2" component="h2" accent="really are." sx={{ color: "#f4eee4" }}>
                    Find out where you
                  </Title>
                  <Typography sx={{ fontSize: 16, lineHeight: 1.6, opacity: 0.85 }}>
                    About 16–20 questions on grammar, vocabulary, reading and listening. They get easier or harder as you answer, and no AI is needed. You get a CEFR level and a plan built around it.
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ pt: 1 }}>
                    <Button component={Link} href="/path/placement" variant="contained" size="large" endIcon={<ArrowForwardRounded />} sx={{ minHeight: 52 }}>
                      {data.activeTest ? "Continue the test" : "Take the level test"}
                    </Button>
                    {data.activeTest && (
                      <Typography sx={{ alignSelf: { sm: "center" }, fontSize: 14, opacity: 0.7 }}>{data.activeTest.answered} answered so far</Typography>
                    )}
                  </Stack>
                </Stack>
              </Panel>
            </Reveal>
          )}

          <Grid container spacing={{ xs: 2.5, md: 3 }}>
            {data.placement && (
              <Grid size={{ xs: 12, md: 5 }}>
                <Reveal index={1}>
                  <CefrCard result={data.placement.result} at={data.placement.at} kannada={kannada} profileLevel={data.user.level} onApplyLevel={applyLevel} applying={applying} />
                </Reveal>
              </Grid>
            )}
            <Grid size={{ xs: 12, md: data.placement ? 7 : 12 }}>
              <Reveal index={2}>
                {showBuilder ? (
                  <PlanBuilder
                    initialGoal={data.plan?.goal ?? data.user.goal}
                    initialMinutes={data.plan?.dailyMinutes ?? data.user.dailyTargetMinutes}
                    basis={basis}
                    onBuilt={() => {
                      setBuilding(false);
                      void reload();
                    }}
                    onCancel={data.plan ? () => setBuilding(false) : undefined}
                  />
                ) : (
                  data.plan && (
                    <PlanSection
                      key={`${data.plan.startDate}-${data.plan.weeks}-${data.plan.goal}`}
                      plan={data.plan}
                      kannada={kannada}
                      onRebuild={() => setBuilding(true)}
                      onChange={(doneTaskIds, note) => setData((d) => (d && d.plan ? { ...d, plan: { ...d.plan, doneTaskIds, note: note ?? d.plan.note } } : d))}
                    />
                  )
                )}
              </Reveal>
            </Grid>
          </Grid>

          <Grid container spacing={{ xs: 2.5, md: 3 }} sx={{ alignItems: "flex-start" }}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Reveal index={3}>
                <Panel pad={3.5}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" }, mb: 2 }}>
                    <Box>
                      <Eyebrow>Mastery map</Eyebrow>
                      <Title variant="h3" accent="one topic at a time" sx={{ mt: 0.5 }}>
                        Your road,
                      </Title>
                    </Box>
                    <Typography sx={{ fontSize: 14, color: "text.secondary", whiteSpace: "nowrap" }}>
                      <b>{data.map.mastered}</b> of {data.map.total} mastered
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", mb: 3 }}>
                    <Tag tone="sage">✓ Mastered</Tag>
                    <Tag tone="accent">In progress</Tag>
                    <Tag>Ready</Tag>
                    <Tag sx={{ borderStyle: "dashed", opacity: 0.7 }}>Later</Tag>
                  </Stack>
                  {data.map.nodes.length ? (
                    <MasteryMap nodes={data.map.nodes} />
                  ) : (
                    <Typography className="serif" color="text.secondary" sx={{ fontSize: 20, py: 4, textAlign: "center" }}>
                      No lessons are published yet.
                    </Typography>
                  )}
                </Panel>
              </Reveal>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={{ xs: 2.5, md: 3 }} sx={{ position: { md: "sticky" }, top: { md: 24 } }}>
                <Reveal index={4}>
                  <CalendarPanel minutes={data.plan?.dailyMinutes ?? data.user.dailyTargetMinutes} hasPlan={!!data.plan} />
                </Reveal>
                <Reveal index={5}>
                  <Panel pad={3}>
                    <Eyebrow>How the map works</Eyebrow>
                    <Typography sx={{ mt: 1, fontSize: 14, color: "text.secondary", lineHeight: 1.6 }}>
                      A topic is <b>mastered</b> when you get 4 of your last 5 answers right in its lesson. Topics above your level ({label(data.user.level)}) open as you grow
                      {data.placement ? `; your test suggests ${CEFR_INFO[data.placement.result.cefr].name.toLowerCase()} (${data.placement.result.cefr})` : ""}. You can still open any lesson.
                    </Typography>
                  </Panel>
                </Reveal>
              </Stack>
            </Grid>
          </Grid>
        </Stack>
      )}
    </>
  );
}
