"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Confetti } from "@/components/motion";
import { ErrorRetry, LoadingBlock, PageHeader, Panel } from "@/components/ui";
import CalendarPanel from "@/components/path/CalendarPanel";
import CefrCard from "@/components/path/CefrCard";
import PlanSection, { PlanBuilder } from "@/components/path/PlanSection";
import { GameStrip, More, NextUp, QuestTrail } from "@/components/path/Quest";
import { CEFR_INFO, type Overview } from "@/components/path/cefr";
import { api, label, useApi } from "@/lib/client";

const SEEN_KEY = "kl_path_conquered"; // topics conquered at the last visit, to celebrate new ones

export default function Page() {
  const { data, error, loading, reload, setData } = useApi<Overview>("/path");
  const [building, setBuilding] = useState(false);
  const [applying, setApplying] = useState(false);
  const [fire, setFire] = useState(0);
  const [newWins, setNewWins] = useState(0);
  const mastered = data?.map.mastered;

  useEffect(() => {
    if (mastered === undefined) return;
    try {
      const raw = localStorage.getItem(SEEN_KEY);
      const before = raw === null ? mastered : Number(raw);
      localStorage.setItem(SEEN_KEY, String(mastered));
      if (mastered > before) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- celebrate once, after the data arrives
        setNewWins(mastered - before);
        setFire((f) => f + 1);
      }
    } catch {
      /* private mode: no celebration memory */
    }
  }, [mastered]);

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
  const basis = data?.placement ? `your level test (${data.placement.result.cefr})` : `your profile level (${label(data?.user.level ?? "beginner")})`;
  const nodes = data?.map.nodes ?? [];
  const hereIdx = nodes.findIndex((n) => n.here);
  const here = hereIdx >= 0 && nodes[hereIdx].state !== "mastered" ? nodes[hereIdx] : null;
  const next = here ? (nodes.slice(hereIdx + 1).find((n) => n.state !== "mastered") ?? null) : null;

  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <title>My path · Akshara Loka</title>
      <Confetti fire={fire} />
      <PageHeader eyebrow="My path" title="Your" accent="quest" subtitle="Conquer one step and the next one opens." />
      {loading && !data && <LoadingBlock rows={3} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={{ xs: 2, md: 2.5 }}>
          {newWins > 0 && (
            <Alert severity="success" onClose={() => setNewWins(0)} sx={{ borderRadius: "16px", fontWeight: 700 }}>
              You conquered {newWins === 1 ? "a new topic" : `${newWins} new topics`}! Keep the run going.
            </Alert>
          )}
          {here ? (
            <NextUp node={here} next={next} />
          ) : (
            nodes.length > 0 && (
              <Panel tone="accent" pad={3.5}>
                <Typography component="h2" sx={{ fontSize: 26, fontWeight: 850 }}>
                  You conquered every step!
                </Typography>
                <Typography sx={{ mt: 1 }}>Revise any topic below, or take on a daily mission to stay sharp.</Typography>
                <Button component={Link} href="/mission" variant="contained" sx={{ mt: 2, minHeight: 48, borderRadius: 999 }}>
                  Daily mission
                </Button>
              </Panel>
            )
          )}
          <GameStrip game={data.game} mastered={data.map.mastered} total={data.map.total} />

          {!data.placement && (
            <Panel tone="accent" pad={2.5}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography component="h2" sx={{ fontSize: 19, fontWeight: 850 }}>
                    Unlock your real level
                  </Typography>
                  <Typography sx={{ fontSize: 14.5 }}>A 12-minute challenge. {data.activeTest ? `${data.activeTest.answered} answered so far.` : "Find out if you are A1 or already higher."}</Typography>
                </Box>
                <Button component={Link} href="/path/placement" variant="contained" endIcon={<ArrowForwardRounded />} sx={{ flexShrink: 0, minHeight: 48, borderRadius: 999 }}>
                  {data.activeTest ? "Continue" : "Take the challenge"}
                </Button>
              </Stack>
            </Panel>
          )}

          {nodes.length ? (
            <QuestTrail nodes={nodes} />
          ) : (
            <Typography className="serif" color="text.secondary" sx={{ fontSize: 20, py: 4, textAlign: "center" }}>
              No lessons are published yet.
            </Typography>
          )}

          {data.placement && (
            <More title={`Your level: ${data.placement.result.cefr} · ${CEFR_INFO[data.placement.result.cefr].name}`} hint="Skill by skill, and retake the challenge">
              <CefrCard result={data.placement.result} at={data.placement.at} kannada={kannada} profileLevel={data.user.level} onApplyLevel={applyLevel} applying={applying} />
            </More>
          )}
          <More title="Study plan and reminders" hint={data.plan ? `Week ${data.plan.currentWeek} of ${data.plan.weeks}` : "Optional: a week-by-week plan for your goal"}>
            <Stack spacing={2}>
              {!data.plan || building ? (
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
                <PlanSection
                  key={`${data.plan.startDate}-${data.plan.weeks}-${data.plan.goal}`}
                  plan={data.plan}
                  kannada={kannada}
                  onRebuild={() => setBuilding(true)}
                  onChange={(doneTaskIds, note) => setData((d) => (d && d.plan ? { ...d, plan: { ...d.plan, doneTaskIds, note: note ?? d.plan.note } } : d))}
                />
              )}
              <CalendarPanel minutes={data.plan?.dailyMinutes ?? data.user.dailyTargetMinutes} hasPlan={!!data.plan} />
            </Stack>
          </More>
        </Stack>
      )}
    </Box>
  );
}
