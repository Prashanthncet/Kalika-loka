"use client";
import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import EmojiEventsRounded from "@mui/icons-material/EmojiEventsRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import LockRounded from "@mui/icons-material/LockRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import { Panel } from "@/components/ui";
import { label } from "@/lib/client";
import type { MapNode, Overview } from "./cefr";

const GOLD = "#d99a1b";
const MASTERY_XP = 50; // same as the server's bonus for a mastered lesson

/** The one thing to do now: the lesson, how close it is, what you win and what it unlocks. */
export function NextUp({ node, next }: { node: MapNode; next: MapNode | null }) {
  const reduce = useReducedMotion();
  const started = node.recent.length > 0;
  const dots = Array.from({ length: 5 }, (_, i) => node.recent[i]);
  const line = started
    ? node.toGo === 1
      ? "So close! One more right answer conquers it."
      : `Just ${node.toGo} more right answers to conquer it.`
    : `Get ${node.toGo} right answers to conquer it.`;
  return (
    <Panel tone="espresso" pad={3.5}>
      <Box aria-hidden component={motion.div} animate={reduce ? undefined : { scale: [1, 1.12, 1], opacity: [0.35, 0.6, 0.35] }} transition={{ duration: 4, repeat: Infinity }} sx={{ position: "absolute", width: 300, height: 300, right: -110, top: -140, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(226,147,88,.55), transparent)" }} />
      <Box sx={{ position: "relative" }}>
        <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: "#e29358 !important" }}>
          Your next win · {label(node.level)}
        </Typography>
        <Typography component="h2" sx={{ mt: 0.75, fontSize: { xs: 26, md: 36 }, fontWeight: 850, letterSpacing: "-0.03em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
          {node.title}
        </Typography>
        <Stack direction="row" role="img" aria-label={`${node.recent.filter(Boolean).length} of your last ${node.recent.length || 5} answers were right`} spacing={1} sx={{ mt: 2, alignItems: "center" }}>
          {dots.map((d, i) => (
            <Box key={i} sx={{ width: 26, height: 26, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: d === true ? "#58a86f" : d === false ? "rgba(226,100,80,.45)" : "transparent", border: "2px solid", borderColor: d === undefined ? "rgba(244,238,228,.3)" : "transparent" }}>
              {d === true && <CheckRounded sx={{ fontSize: 17, color: "#fff" }} />}
            </Box>
          ))}
        </Stack>
        <Typography sx={{ mt: 1.25, fontSize: 16, fontWeight: 700 }}>{line}</Typography>
        <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 1.75, flexWrap: "wrap" }}>
          <Box sx={{ px: 1.5, py: 0.75, borderRadius: 999, bgcolor: "rgba(217,154,27,.22)", border: `1px solid ${GOLD}`, fontWeight: 800, fontSize: 13.5 }}>Win +{MASTERY_XP} XP</Box>
          {next && (
            <Box sx={{ px: 1.5, py: 0.75, borderRadius: 999, border: "1px solid rgba(244,238,228,.25)", fontSize: 13.5, display: "inline-flex", alignItems: "center", gap: 0.75, minWidth: 0, maxWidth: "100%" }}>
              <LockRounded sx={{ fontSize: 15, flexShrink: 0 }} />
              <Box component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                Unlocks: {next.title}
              </Box>
            </Box>
          )}
        </Stack>
        <Button component={Link} href={`/learn/${node.slug}`} variant="contained" size="large" endIcon={<ArrowForwardRounded />} sx={{ mt: 2.5, minHeight: 56, px: 4, borderRadius: 999, fontSize: 18, fontWeight: 800, textTransform: "none", width: { xs: "100%", sm: "auto" } }}>
          {started ? "Finish it now" : "Start this step"}
        </Button>
      </Box>
    </Panel>
  );
}

/** Streak, XP level and topics conquered. */
export function GameStrip({ game, mastered, total }: { game: Overview["game"]; mastered: number; total: number }) {
  const tile = (icon: React.ReactNode, big: React.ReactNode, small: string, bar?: number) => (
    <Box sx={{ minWidth: 0, p: { xs: 1.25, sm: 2 }, borderRadius: "22px", bgcolor: "background.paper", border: 1, borderColor: "divider", textAlign: "center" }}>
      <Stack direction="row" spacing={0.5} sx={{ justifyContent: "center", alignItems: "center" }}>
        {icon}
        <Typography sx={{ fontWeight: 850, fontSize: { xs: 20, sm: 28 }, letterSpacing: "-0.02em", lineHeight: 1.1, whiteSpace: "nowrap" }}>{big}</Typography>
      </Stack>
      <Typography sx={{ fontSize: { xs: 11.5, sm: 13.5 }, color: "text.secondary", fontWeight: 650, mt: 0.25 }}>{small}</Typography>
      {bar !== undefined && (
        <Box aria-hidden sx={{ mt: 0.75, height: 6, borderRadius: 6, bgcolor: "surfaceContainerHigh", overflow: "hidden" }}>
          <Box sx={{ width: `${Math.max(4, bar)}%`, height: "100%", bgcolor: "primary.main" }} />
        </Box>
      )}
    </Box>
  );
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: { xs: 1, sm: 2 } }}>
      {tile(<LocalFireDepartmentRounded sx={{ color: game.streak ? "#e8772e" : "text.disabled" }} />, game.streak, "day streak")}
      {tile(null, `Lv ${game.level}`, `${game.toNext} XP to Lv ${game.level + 1}`, (game.intoLevel / Math.max(1, game.levelSize)) * 100)}
      {tile(<EmojiEventsRounded sx={{ color: mastered ? GOLD : "text.disabled" }} />, `${mastered}/${total}`, "conquered", (mastered / Math.max(1, total)) * 100)}
    </Box>
  );
}

type Kind = "done" | "here" | "open" | "locked";

function Step({ node, kind, last }: { node: MapNode; kind: Kind; last: boolean }) {
  const reduce = useReducedMotion();
  const link = kind !== "locked";
  const size = kind === "here" ? 56 : 44;
  return (
    <Box component="li" sx={{ position: "relative", display: "flex", gap: 1.5, alignItems: "center", pb: last ? 0 : 2, listStyle: "none" }}>
      {!last && <Box aria-hidden sx={{ position: "absolute", left: 27, top: "50%", bottom: "-50%", width: 3, borderRadius: 3, bgcolor: kind === "done" ? "#58a86f" : "divider" }} />}
      <Box sx={{ width: 56, flexShrink: 0, display: "grid", placeItems: "center", position: "relative" }} aria-hidden>
        {kind === "here" && !reduce && <Box component={motion.span} animate={{ scale: [1, 1.45], opacity: [0.55, 0] }} transition={{ duration: 1.8, repeat: Infinity }} sx={{ position: "absolute", width: size, height: size, borderRadius: "50%", bgcolor: "primary.main" }} />}
        <Box sx={{ position: "relative", width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center", color: kind === "locked" ? "text.disabled" : "#fff", bgcolor: kind === "done" ? "#3f8a5a" : kind === "here" ? "primary.main" : kind === "open" ? "#c98a1b" : "surfaceContainerHigh", boxShadow: kind === "locked" ? "none" : "0 10px 18px -10px rgba(60,30,10,.7)" }}>
          {kind === "done" ? <CheckRounded /> : kind === "locked" ? <LockRounded fontSize="small" /> : <PlayArrowRounded fontSize={kind === "here" ? "large" : "medium"} />}
        </Box>
      </Box>
      <ButtonBase
        {...(link ? { component: Link, href: `/learn/${node.slug}` } : { disabled: true, component: "div" })}
        sx={{ flex: 1, minWidth: 0, minHeight: 52, justifyContent: "flex-start", textAlign: "left", p: 1.25, borderRadius: "16px", border: 1.5, borderColor: kind === "here" ? "primary.main" : "transparent", bgcolor: kind === "here" ? "primaryContainer.main" : "transparent", opacity: kind === "locked" ? 0.55 : 1, "&:hover": link ? { bgcolor: "action.hover" } : undefined }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: kind === "here" ? 850 : 700, fontSize: kind === "here" ? 17 : 15, lineHeight: 1.3, overflowWrap: "anywhere" }}>{node.title}</Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary", fontWeight: 650 }}>
            {kind === "done" ? "Conquered · tap to revise" : kind === "here" ? `You are here · ${node.toGo} right to go` : kind === "open" ? `${node.recent.length ? "Started" : "Open"} · ${node.toGo} right to go` : "Locked · conquer the step above"}
          </Typography>
        </Box>
      </ButtonBase>
    </Box>
  );
}

/** One level of lessons: a "world" with its own trophy. */
function World({ n, level, nodes, hereAt, ahead, defaultOpen }: { n: number; level: string; nodes: MapNode[]; hereAt: string | null; ahead: Set<string>; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [showDone, setShowDone] = useState(false);
  const done = nodes.filter((x) => x.state === "mastered").length;
  const left = nodes.length - done;
  const hereIdx = nodes.findIndex((x) => x.slug === hereAt);
  // only unfinished steps further along the path than "you are here" are locked; earlier ones can still be won
  const kindOf = (x: MapNode): Kind => (x.state === "mastered" ? "done" : x.slug === hereAt ? "here" : x.state === "in_progress" || !ahead.has(x.slug) ? "open" : "locked");
  // keep the trail short: fold away all but the last conquered step before "here"
  const before = nodes.slice(0, Math.max(0, hereIdx)).filter((x) => x.state === "mastered");
  const folded = showDone || before.length <= 1 ? [] : before.slice(0, -1);
  const shown = nodes.filter((x) => !folded.includes(x));
  const id = `world-${level}`;
  return (
    <Panel pad={2}>
      <ButtonBase onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={id} sx={{ width: "100%", minHeight: 56, borderRadius: "16px", justifyContent: "flex-start", textAlign: "left", gap: 1.5, p: 0.5 }}>
        <Box aria-hidden sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: "16px", display: "grid", placeItems: "center", bgcolor: left === 0 ? GOLD : "surfaceContainerHigh", color: left === 0 ? "#fff" : "text.secondary" }}>
          <EmojiEventsRounded />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" sx={{ fontWeight: 850, fontSize: 18, lineHeight: 1.25 }}>
            World {n} · {label(level)}
          </Typography>
          <Typography sx={{ fontSize: 13.5, color: "text.secondary", fontWeight: 650 }}>
            {left === 0 ? "Trophy won!" : `${left} ${left === 1 ? "step" : "steps"} to the ${label(level)} trophy`}
          </Typography>
          <Box aria-hidden sx={{ mt: 0.75, height: 6, borderRadius: 6, bgcolor: "surfaceContainerHigh", overflow: "hidden" }}>
            <Box sx={{ width: `${(done / Math.max(1, nodes.length)) * 100}%`, height: "100%", bgcolor: GOLD }} />
          </Box>
        </Box>
        <ExpandMoreRounded aria-hidden sx={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
      </ButtonBase>
      <Collapse in={open} id={id} unmountOnExit>
        <Box sx={{ pt: 2 }}>
          {folded.length > 0 && (
            <Button onClick={() => setShowDone(true)} sx={{ mb: 1.5, minHeight: 44, textTransform: "none", fontWeight: 750, color: "#3f8a5a" }} startIcon={<CheckRounded />}>
              {folded.length} more conquered. Show
            </Button>
          )}
          <Box component="ol" sx={{ p: 0, m: 0 }}>
            {shown.map((x, i) => (
              <Step key={x.slug} node={x} kind={kindOf(x)} last={i === shown.length - 1} />
            ))}
          </Box>
        </Box>
      </Collapse>
    </Panel>
  );
}

export function QuestTrail({ nodes }: { nodes: MapNode[] }) {
  const here = nodes.find((x) => x.here) ?? null;
  const ahead = new Set(here ? nodes.slice(nodes.indexOf(here) + 1).map((x) => x.slug) : []);
  const levels = [...new Set(nodes.map((x) => x.level))];
  const current = here?.level ?? levels[0];
  return (
    <Stack spacing={1.5}>
      {levels.map((l, i) => (
        <World key={l} n={i + 1} level={l} nodes={nodes.filter((x) => x.level === l)} hereAt={here?.slug ?? null} ahead={ahead} defaultOpen={l === current} />
      ))}
    </Stack>
  );
}

/** A closed-by-default section for the details that are useful now and then. */
export function More({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Box>
      <ButtonBase onClick={() => setOpen((v) => !v)} aria-expanded={open} sx={{ width: "100%", minHeight: 60, justifyContent: "space-between", textAlign: "left", gap: 1.5, px: 2, py: 1.25, borderRadius: "20px", border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 16 }}>{title}</Typography>
          <Typography sx={{ fontSize: 13.5, color: "text.secondary" }}>{hint}</Typography>
        </Box>
        <ExpandMoreRounded aria-hidden sx={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
      </ButtonBase>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ pt: 1.5 }}>{children}</Box>
      </Collapse>
    </Box>
  );
}
