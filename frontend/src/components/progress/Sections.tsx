"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import { Empty, Eyebrow, Panel, Stat, Tag } from "@/components/ui";
import { label } from "@/lib/client";
import { ago, shortDate, type Stage, type Tracker } from "./types";

const H = ({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) => (
  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" }, mb: 2 }}>
    <Box sx={{ minWidth: 0 }}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Typography variant="h4" component="h2" sx={{ mt: 0.5, overflowWrap: "anywhere" }}>
        {title}
      </Typography>
    </Box>
    {action}
  </Stack>
);
const linkBtn = { minHeight: 44, alignSelf: { xs: "flex-start", sm: "center" } } as const;
const grid = (min: number) => ({ display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`, gap: 2 }) as const;

/* 1. headline numbers */
export function SummaryCards({ s }: { s: Tracker["summary"] }) {
  const reduce = useReducedMotion();
  const pct = Math.min(100, Math.round((s.intoLevel / Math.max(1, s.levelSize)) * 100));
  return (
    <Box sx={grid(220)}>
      <Panel pad={2.5}>
        <Eyebrow>Level</Eyebrow>
        <Typography sx={{ fontSize: 36, fontWeight: 850, letterSpacing: "-0.04em", lineHeight: 1.1 }}>{s.level}</Typography>
        <Box role="progressbar" aria-label="Progress to next level" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} sx={{ height: 8, borderRadius: 8, bgcolor: "divider", overflow: "hidden", my: 1 }}>
          <Box component={motion.div} initial={reduce ? false : { width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} sx={{ height: "100%", bgcolor: "primary.main" }} />
        </Box>
        <Typography variant="caption" color="text.secondary">
          {s.xp} XP · {s.toNext} to level {s.level + 1}
        </Typography>
      </Panel>
      <Panel pad={2.5}>
        <Eyebrow>Streak</Eyebrow>
        <Typography sx={{ fontSize: 36, fontWeight: 850, letterSpacing: "-0.04em", lineHeight: 1.1, display: "flex", alignItems: "center", gap: 0.5 }}>
          <LocalFireDepartmentRounded sx={{ color: s.streak ? "#e8772e" : "text.disabled", fontSize: 34 }} />
          {s.streak}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          days in a row · best {s.bestStreak}
        </Typography>
      </Panel>
      <Panel pad={2.5}>
        <Eyebrow>Active days</Eyebrow>
        <Typography sx={{ fontSize: 36, fontWeight: 850, letterSpacing: "-0.04em", lineHeight: 1.1 }}>{s.activeDays30}</Typography>
        <Typography variant="caption" color="text.secondary">
          of the last 30 · {s.activeDays} in total
        </Typography>
      </Panel>
      <Panel pad={2.5}>
        <Eyebrow>Practice time</Eyebrow>
        <Typography sx={{ fontSize: 36, fontWeight: 850, letterSpacing: "-0.04em", lineHeight: 1.1 }}>
          {s.estMinutes7}
          <Box component="span" sx={{ fontSize: 16, fontWeight: 600, ml: 0.5 }}>
            min this week
          </Box>
        </Typography>
        <Typography variant="caption" color="text.secondary">
          about {s.estMinutes} min in total (estimate) · last active {ago(s.lastActiveAt)}
        </Typography>
      </Panel>
    </Box>
  );
}

/* 2. features used */
export function Features({ t }: { t: Tracker }) {
  const max = Math.max(1, ...t.features.map((f) => f.count));
  return (
    <Panel>
      <H eyebrow="What you are learning" title="Every feature you have used" />
      {t.features.length === 0 ? (
        <Empty>Nothing yet. Start with one Talk or a Grammar lesson.</Empty>
      ) : (
        <Box component="ul" sx={{ ...grid(280), listStyle: "none", p: 0, m: 0 }}>
          {t.features.map((f) => (
            <Box component="li" key={f.type} sx={{ minWidth: 0 }}>
              <Box component={Link} href={f.href} sx={{ display: "block", minHeight: 44, py: 0.75, color: "inherit", textDecoration: "none", borderRadius: 2, "&:hover .nm": { color: "primary.main" }, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 } }}>
                <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}>
                  <Typography className="nm" sx={{ fontWeight: 700 }}>
                    {f.label}
                  </Typography>
                  <Typography className="mono" sx={{ fontWeight: 700 }}>
                    {f.count}
                  </Typography>
                </Stack>
                <Box aria-hidden sx={{ height: 6, borderRadius: 6, bgcolor: "divider", my: 0.5, overflow: "hidden" }}>
                  <Box sx={{ height: "100%", width: `${Math.max(4, (f.count / max) * 100)}%`, bgcolor: "primary.main" }} />
                </Box>
                <Typography variant="caption" color="text.secondary">
                  ~{f.minutes} min · {f.last7} this week · {ago(f.lastAt)}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}
      {t.notUsed.length > 0 && (
        <Box sx={{ mt: 2.5 }}>
          <Typography sx={{ fontWeight: 700, mb: 1 }}>Not tried yet</Typography>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            {t.notUsed.map((n) => (
              <Button key={n.type} component={Link} href={n.href} variant="outlined" size="small" sx={{ height: 44, minHeight: 44, borderRadius: 999 }}>
                {n.label}
              </Button>
            ))}
          </Stack>
        </Box>
      )}
    </Panel>
  );
}

/* 3. skills at a glance */
export function Skills({ l }: { l: Tracker["learning"] }) {
  const acc = l.lessons.answered ? Math.round((l.lessons.correct / l.lessons.answered) * 100) : null;
  const m = l.made;
  return (
    <Panel>
      <H eyebrow="Skills" title="Your skills at a glance" action={<Button component={Link} href="/mistakes" variant="outlined" endIcon={<ArrowForwardRounded />} sx={linkBtn}>Mistake book</Button>} />
      <Box sx={grid(160)}>
        <Stat value={`${l.lessons.mastered}/${l.lessons.total}`} label="Lessons mastered" hint={acc === null ? `${l.lessons.started} started` : `${l.lessons.started} started · ${acc}% answers correct`} />
        <Stat value={l.words.saved} label="Words saved" hint={`${l.words.wellKnown} well known · ${l.words.dueNow} due now`} />
        <Stat value={l.mistakes.open} label="Mistakes to fix" hint={`${l.mistakes.fixed} fixed so far`} />
        <Stat value={m.talkSessions + m.roleSessions} label="Conversations" hint={`${m.talkSessions} Talk · ${m.roleSessions} role-play`} />
        <Stat value={m.classes + m.debates} label="Classroom" hint={`${m.classes} classes · ${m.debates} debates`} />
        <Stat value={m.writings} label="Texts written" hint={`${m.libraryDocs} library notes`} />
      </Box>
      <Typography sx={{ fontWeight: 700, mt: 3, mb: 1 }}>Mistakes that keep coming back</Typography>
      {l.mistakes.top.length === 0 ? (
        <Empty>No mistakes recorded yet. Keep practising.</Empty>
      ) : (
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
          {l.mistakes.top.map((x) => (
            <Tag key={x.category} tone="accent" sx={{ height: 32, fontSize: 13.5 }}>
              {label(x.category)} <Box component="span" className="mono" sx={{ opacity: 0.7 }}>×{x.count}</Box>
            </Tag>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

/* 4. mission journey */
const STAGES: { k: Stage; name: string }[] = [
  { k: "easy", name: "Easy" },
  { k: "medium", name: "Intermediate" },
  { k: "hard", name: "Advanced" },
];
const TONE = { completed: "sage", skipped: "line", open: "accent" } as const;
const STATUS = { completed: "Completed", skipped: "Skipped", open: "Open" } as const;

export function Missions({ m }: { m: Tracker["missions"] }) {
  return (
    <Panel>
      <H eyebrow="Daily mission journey" title={`${m.completed} completed · ${m.skipped} skipped`} action={<Button component={Link} href="/mission" variant="contained" endIcon={<ArrowForwardRounded />} sx={linkBtn}>{m.open ? "Continue mission" : "Open missions"}</Button>} />
      {m.open && (
        <Typography sx={{ mb: 2 }}>
          Day {m.open.seq} is open: <b>{m.open.done}</b> of {m.open.total} tasks done, now in the <b>{STAGES.find((s) => s.k === m.open!.stage)?.name}</b> stage.
        </Typography>
      )}
      {m.history.length === 0 ? (
        <Empty>No missions yet. Open the Daily mission to begin your journey.</Empty>
      ) : (
        <Box component="ul" aria-label="Mission history" sx={{ listStyle: "none", p: 0, m: 0, borderTop: 1, borderColor: "divider" }}>
          {m.history.map((h) => (
            <Stack component="li" key={h.seq} direction="row" sx={{ alignItems: "center", gap: 1.5, minHeight: 52, py: 0.75, borderBottom: 1, borderColor: "divider", flexWrap: "wrap" }}>
              <Typography sx={{ fontWeight: 800, minWidth: 64 }}>Day {h.seq}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 48 }}>
                {shortDate(h.day)}
              </Typography>
              <Tag tone={TONE[h.status]}>{STATUS[h.status]}</Tag>
              <Typography className="mono" sx={{ fontSize: 13 }}>
                {h.done}/{h.total}
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ ml: "auto" }} role="img" aria-label={STAGES.map((s) => `${s.name} ${h.features.filter((f) => f.stage === s.k).every((f) => f.done) && h.done > 0 ? "done" : "not done"}`).join(", ")}>
                {STAGES.map((s) => {
                  const fs = h.features.filter((f) => f.stage === s.k);
                  const full = h.status === "completed" || (fs.length > 0 && fs.every((f) => f.done) && h.done >= 3);
                  return <Box key={s.k} title={s.name} sx={{ width: 12, height: 12, borderRadius: "50%", bgcolor: full ? "#3f8a5a" : "divider" }} />;
                })}
              </Stack>
            </Stack>
          ))}
        </Box>
      )}
    </Panel>
  );
}

/* 5. 30-day timeline */
export function Timeline({ days }: { days: Tracker["timeline"] }) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((s, d) => s + d.count, 0);
  return (
    <Panel>
      <H eyebrow="Last 30 days" title={`${total} practice${total === 1 ? "" : "s"} in 30 days`} />
      <Box role="list" aria-label="Practice per day, last 30 days" sx={{ display: "flex", alignItems: "flex-end", gap: { xs: "2px", sm: "4px" }, height: 140 }}>
        {days.map((d, i) => (
          <Box key={d.day} role="listitem" aria-label={`${shortDate(d.day)}: ${d.count} practices, about ${d.minutes} min`} title={`${shortDate(d.day)}: ${d.count} practices, ~${d.minutes} min`} sx={{ flex: 1, minWidth: 0, height: "100%", display: "flex", alignItems: "flex-end" }}>
            <Box component={motion.div} initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, delay: i * 0.01 }} sx={{ width: "100%", height: `${Math.max(d.count ? 8 : 2, (d.count / max) * 100)}%`, transformOrigin: "bottom", borderRadius: "4px 4px 2px 2px", bgcolor: d.count ? (i === days.length - 1 ? "primary.main" : "ink") : "divider" }} />
          </Box>
        ))}
      </Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", mt: 0.75 }}>
        <Typography variant="caption" color="text.secondary">{shortDate(days[0].day)}</Typography>
        <Typography variant="caption" color="text.secondary">Today</Typography>
      </Stack>
    </Panel>
  );
}

/* 6. recent */
export function Recent({ items }: { items: Tracker["recent"] }) {
  return (
    <Panel>
      <H eyebrow="Recent activity" title="What you did lately" />
      {items.length === 0 ? (
        <Empty>Nothing yet.</Empty>
      ) : (
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, borderTop: 1, borderColor: "divider" }}>
          {items.map((a, i) => (
            <Stack component="li" key={i} direction="row" sx={{ gap: 1.5, py: 1, minHeight: 44, borderBottom: 1, borderColor: "divider", alignItems: "baseline" }}>
              <Typography sx={{ fontWeight: 700, flexShrink: 0 }}>{a.label}</Typography>
              <Typography color="text.secondary" noWrap sx={{ minWidth: 0, flex: 1, fontSize: 14 }}>
                {a.detail}
              </Typography>
              <Typography variant="caption" color="text.disabled" sx={{ flexShrink: 0 }}>
                {ago(a.at)}
              </Typography>
            </Stack>
          ))}
        </Box>
      )}
    </Panel>
  );
}
