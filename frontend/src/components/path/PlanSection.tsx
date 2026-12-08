"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import AutoAwesomeOutlined from "@mui/icons-material/AutoAwesomeOutlined";
import { ErrorRetry, Eyebrow, Panel, Tag, Thinking, Title } from "@/components/ui";
import { api } from "@/lib/client";
import { GOAL_LABEL, type Overview } from "./cefr";

/** Choose goal, length and daily minutes; the server builds the plan with rules (no AI needed). */
export function PlanBuilder({ initialGoal, initialMinutes, basis, onBuilt, onCancel }: { initialGoal: string; initialMinutes: number; basis: string; onBuilt: () => void; onCancel?: () => void }) {
  const [goal, setGoal] = useState(initialGoal);
  const [weeks, setWeeks] = useState<4 | 8 | 12>(8);
  const [minutes, setMinutes] = useState([10, 15, 20, 30, 45].includes(initialMinutes) ? initialMinutes : 15);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function build() {
    setBusy(true);
    setErr(null);
    try {
      await api("/path/plan", { method: "POST", json: { goal, weeks, dailyMinutes: minutes } });
      onBuilt();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const row = (title: string, children: React.ReactNode) => (
    <Box>
      <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1 }}>{title}</Typography>
      <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
        {children}
      </Stack>
    </Box>
  );
  const chip = (on: boolean, text: string, click: () => void) => (
    <Chip key={text} label={text} onClick={click} color={on ? "primary" : "default"} variant={on ? "filled" : "outlined"} aria-pressed={on} sx={{ height: 40, px: 0.5, fontSize: 14 }} />
  );
  return (
    <Panel pad={3.5}>
      <Eyebrow>Study plan</Eyebrow>
      <Title variant="h3" accent="week by week" sx={{ mt: 0.5 }}>
        Build your plan,
      </Title>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3, fontSize: 15 }}>
        Based on {basis}. Each week has one focus and a short task for each day, linked to the right practice page.
      </Typography>
      <Stack spacing={2.5}>
        {row("Goal", Object.entries(GOAL_LABEL).map(([k, v]) => chip(goal === k, v, () => setGoal(k))))}
        {row("Length", ([4, 8, 12] as const).map((n) => chip(weeks === n, `${n} weeks`, () => setWeeks(n))))}
        {row("Time per day", [10, 15, 20, 30, 45].map((n) => chip(minutes === n, `${n} min`, () => setMinutes(n))))}
      </Stack>
      {err && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={err} onRetry={build} />
        </Box>
      )}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 3 }}>
        <Button variant="contained" size="large" onClick={build} disabled={busy}>
          {busy ? "Building…" : "Build my plan"}
        </Button>
        {onCancel && (
          <Button onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
      </Stack>
    </Panel>
  );
}

/** This week's plan with tickable tasks, week stepper and an optional AI note. */
export default function PlanSection({ plan, kannada, onChange, onRebuild }: { plan: NonNullable<Overview["plan"]>; kannada: boolean; onChange: (done: string[], note?: { en: string; kn?: string }) => void; onRebuild: () => void }) {
  const [week, setWeek] = useState(plan.currentWeek);
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteFailed, setNoteFailed] = useState(false);
  const [dir, setDir] = useState(1);
  const w = plan.plan.find((x) => x.n === week) ?? plan.plan[0];
  const done = new Set(plan.doneTaskIds);
  const doneCount = w.tasks.filter((t) => done.has(t.id)).length;
  const start = new Date(plan.startDate);

  async function toggle(id: string) {
    const next = !done.has(id);
    const optimistic = next ? [...plan.doneTaskIds, id] : plan.doneTaskIds.filter((x) => x !== id);
    onChange(optimistic);
    try {
      const r = await api<{ doneTaskIds: string[] }>("/path/plan/tasks", { method: "PATCH", json: { taskId: id, done: next } });
      onChange(r.doneTaskIds);
    } catch {
      onChange(plan.doneTaskIds);
    }
  }
  async function makeNote() {
    setNoteBusy(true);
    setNoteFailed(false);
    try {
      const r = await api<{ note: { en: string; kn?: string } | null }>("/path/plan/note", { method: "POST" });
      if (r.note) onChange(plan.doneTaskIds, r.note);
      else setNoteFailed(true);
    } catch {
      setNoteFailed(true);
    } finally {
      setNoteBusy(false);
    }
  }
  const go = (d: number) => {
    setDir(d);
    setWeek((n) => Math.max(1, Math.min(plan.weeks, n + d)));
  };
  const weekDate = (day: number) => {
    const d = new Date(start.getTime() + ((w.n - 1) * 7 + day - 1) * 86400_000);
    return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
  };

  return (
    <Panel pad={3.5} sx={{ height: "100%" }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Eyebrow>
            {GOAL_LABEL[plan.goal] ?? "Plan"} · {plan.weeks} weeks · {plan.dailyMinutes} min/day
          </Eyebrow>
          <Title variant="h3" accent={`week ${w.n}`} sx={{ mt: 0.5 }}>
            {w.n === plan.currentWeek ? "This is" : "Plan for"}
          </Title>
        </Box>
        <Stack direction="row" sx={{ flexShrink: 0, mt: -0.5 }}>
          <IconButton aria-label="Previous week" onClick={() => go(-1)} disabled={week <= 1}>
            <ChevronLeftRounded />
          </IconButton>
          <IconButton aria-label="Next week" onClick={() => go(1)} disabled={week >= plan.weeks}>
            <ChevronRightRounded />
          </IconButton>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.5, flexWrap: "wrap", alignItems: "center" }}>
        <Tag tone="accent">{w.phase}</Tag>
        <Typography sx={{ fontSize: 14.5, color: "text.secondary", minWidth: 0 }}>
          Focus: <b>{w.focus}</b>
        </Typography>
      </Stack>
      <Stack direction="row" spacing={1.5} sx={{ mt: 2, alignItems: "center" }}>
        <LinearProgress variant="determinate" value={(doneCount / w.tasks.length) * 100} aria-label="Tasks done this week" sx={{ flex: 1, height: 6, borderRadius: 6 }} />
        <Typography sx={{ fontSize: 13, color: "text.secondary", whiteSpace: "nowrap" }}>
          {doneCount}/{w.tasks.length} done
        </Typography>
      </Stack>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <Box component={motion.ul} key={w.n} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }} transition={{ duration: 0.25 }} sx={{ listStyle: "none", p: 0, m: 0, mt: 2 }}>
          {w.tasks.map((t) => {
            const isDone = done.has(t.id);
            return (
              <Box component="li" key={t.id} sx={{ display: "flex", gap: 1, alignItems: "flex-start", py: 1.25, borderTop: "1px solid", borderColor: "divider" }}>
                <Checkbox checked={isDone} onChange={() => toggle(t.id)} slotProps={{ input: { "aria-label": `Mark “${t.title}” done` } }} sx={{ mt: -0.5, ml: -1 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "text.disabled" }}>
                    Day {t.day} · {weekDate(t.day)} · {t.minutes} min
                  </Typography>
                  <Typography sx={{ fontWeight: 700, fontSize: 15.5, mt: 0.25, textDecoration: isDone ? "line-through" : "none", opacity: isDone ? 0.55 : 1, overflowWrap: "anywhere" }}>{t.title}</Typography>
                  <Typography sx={{ fontSize: 13.5, color: "text.secondary", lineHeight: 1.5 }}>{t.detail}</Typography>
                </Box>
                <IconButton component={Link} href={t.href} aria-label={`Open: ${t.title}`} sx={{ color: "primary.main", flexShrink: 0 }}>
                  <ArrowOutwardRounded fontSize="small" />
                </IconButton>
              </Box>
            );
          })}
        </Box>
      </AnimatePresence>
      <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 1 }}>
        Ticking only marks the plan. Your practice is counted by the page each task opens.
      </Typography>

      <Box sx={{ mt: 2.5, pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
        {plan.note ? (
          <Box>
            <Typography className="serif" sx={{ fontSize: 19, lineHeight: 1.4 }}>
              “{plan.note.en}”
            </Typography>
            {kannada && plan.note.kn && (
              <Typography className="kn" lang="kn" sx={{ mt: 0.75, fontSize: 14.5, color: "text.secondary" }}>
                {plan.note.kn}
              </Typography>
            )}
            <Typography variant="caption" color="text.disabled">
              Note written by the local AI model.
            </Typography>
          </Box>
        ) : noteBusy ? (
          <Thinking label="Writing a short note about your plan" note="The local model takes about half a minute." />
        ) : (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
            <Button variant="tonal" startIcon={<AutoAwesomeOutlined />} onClick={makeNote}>
              Add a personal note
            </Button>
            {noteFailed && (
              <Typography variant="body2" color="text.secondary">
                The AI note is unavailable right now. Your plan works without it.
              </Typography>
            )}
          </Stack>
        )}
        <Button onClick={onRebuild} sx={{ mt: 1.5, ml: -1 }}>
          Change plan
        </Button>
      </Box>
    </Panel>
  );
}
