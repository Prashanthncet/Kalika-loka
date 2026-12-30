"use client";
/**
 * Phone home (below md). Material 3 structure on the editorial palette: greeting + streak/XP hero, shortcut circles
 * for every practice section, "continue where you left off" with today's plan as an M3 list, tabs over a
 * swipeable carousel (games / role-plays), milestones, and an extended "Talk" FAB that shrinks to an icon on scroll.
 * Uses the data the dashboard already loads plus the existing /games and /speaking/scenarios lists.
 */
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import type { SvgIconComponent } from "@mui/icons-material";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import LocalFireDepartmentRounded from "@mui/icons-material/LocalFireDepartmentRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import StyleOutlined from "@mui/icons-material/StyleOutlined";
import TodayOutlined from "@mui/icons-material/TodayOutlined";
import WorkspacePremiumOutlined from "@mui/icons-material/WorkspacePremiumOutlined";
import { CountUp, ProgressRing } from "../motion";
import { nav } from "../nav";
import { label, useApi } from "@/lib/client";
import MissionCard from "../mission/MissionCard";
import Carousel, { type Slide } from "./Carousel";
import TalkFab from "./TalkFab";

export type Today = {
  name: string;
  streak: number;
  level: number;
  xp: number;
  intoLevel: number;
  levelSize: number;
  toNext: number;
  masteredLessons: number;
  badges: { id: string; title: string; hint: string; earned: boolean; have: number; need: number }[];
  dailyTargetMinutes: number;
  estMinutesToday: number;
  activitiesThisWeek: number;
  recommendedLesson: { slug: string; title: string; topic: string; level: string; minutes: number } | null;
  vocabDue: number;
};

type GameHub = { games: { id: string; title: string; blurb: string; best: number; plays: number }[] };
type Scenarios = { scenarios: { id: string; title: string; level: string; description?: string; category: string; goal: string }[] };

const EASE = [0.2, 0, 0, 1] as const; // M3 standard
const SHORTCUTS: [string, string][] = [
  ["/talk", "Talk"],
  ["/speak", "Role-play"],
  ["/pronounce", "Pronounce"],
  ["/write", "Write"],
  ["/games", "Games"],
  ["/mistakes", "Mistakes"],
  ["/vocabulary", "Flashcards"],
  ["/learn", "Lessons"],
];

/** Section header: M3 title large with an optional text-button action. */
function Head({ title, sub, action }: { title: string; sub?: string; action?: { label: string; href: string } }) {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 1.5, mt: 4, mb: 1.5 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h2" sx={{ fontSize: 20, lineHeight: "28px", fontWeight: 750, letterSpacing: "-0.02em" }}>
          {title}
        </Typography>
        {sub && (
          <Typography sx={{ fontSize: 13, lineHeight: "18px", color: "text.secondary", mt: 0.25 }}>
            {sub}
          </Typography>
        )}
      </Box>
      {action && (
        <Button component={Link} href={action.href} size="small" endIcon={<ArrowForwardRounded sx={{ fontSize: "16px !important" }} />} sx={{ flexShrink: 0, mr: -1, color: "primary.main" }}>
          {action.label}
        </Button>
      )}
    </Box>
  );
}

function In({ children, i = 0 }: { children: React.ReactNode; i?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 + i * 0.05, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** One M3 list row: leading icon, headline + supporting text, trailing chevron. */
function Row({ href, icon: Icon, title, text, tone = "sand" }: { href: string; icon: SvgIconComponent; title: string; text?: string; tone?: "sand" | "accent" | "sage" }) {
  const bg = { sand: "surfaceContainerHigh", accent: "primaryContainer.main", sage: "sage.soft" }[tone];
  const fg = { sand: "text.primary", accent: "primaryContainer.contrastText", sage: "sage.main" }[tone];
  return (
    <ButtonBase component={Link} href={href} sx={{ width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 2, px: 2, py: 1, textAlign: "left", justifyContent: "flex-start", "& .MuiTouchRipple-root": { color: "primary.main" } }}>
      <Box sx={{ width: 40, height: 40, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: bg, color: fg, flexShrink: 0 }}>
        <Icon sx={{ fontSize: 20 }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 15, lineHeight: "22px", fontWeight: 650 }}>{title}</Typography>
        {text && <Typography sx={{ fontSize: 13, lineHeight: "18px", color: "text.secondary" }}>{text}</Typography>}
      </Box>
      <ChevronRightRounded sx={{ color: "text.secondary", flexShrink: 0 }} />
    </ButtonBase>
  );
}

export default function PhoneHome({ data, first, part, today, kn, extras }: { data: Today; first: string; part: { en: string; kn: string }; today: string; kn: boolean; extras: { due?: number; cefr?: string } }) {
  const games = useApi<GameHub>("/games");
  const scenes = useApi<Scenarios>("/speaking/scenarios");
  const [tab, setTab] = useState(0);
  const pct = Math.min(100, Math.round((data.estMinutesToday / Math.max(1, data.dailyTargetMinutes)) * 100));
  const levelPct = Math.round((data.intoLevel / Math.max(1, data.levelSize)) * 100);
  const due = extras.due ?? 0;
  const earned = data.badges.filter((b) => b.earned).length;

  const gameSlides: Slide[] = (games.data?.games ?? []).map((g) => ({
    key: g.id,
    href: `/games/${g.id}`,
    title: g.title,
    text: g.blurb,
    meta: g.plays ? `Best ${g.best} · ${g.plays} play${g.plays === 1 ? "" : "s"}` : "New for you",
    cta: "Play",
  }));
  const sceneSlides: Slide[] = (scenes.data?.scenarios ?? []).slice(0, 10).map((s) => ({
    key: s.id,
    href: "/speak",
    title: s.title,
    text: s.description || s.goal,
    meta: `${label(s.category || "daily")} · ${label(s.level)}`,
    cta: "Role-play",
  }));

  return (
    <Box sx={{ pb: 9 /* room for the FAB */ }}>
      {/* Hero: greeting, streak, level / XP, daily goal */}
      <In>
        <Box sx={{ position: "relative", overflow: "hidden", borderRadius: "28px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", p: 2.5, mt: 0.5 }}>
          <Box aria-hidden sx={{ position: "absolute", right: -60, top: -70, width: 200, height: 200, borderRadius: "50%", bgcolor: "rgba(255,255,255,.18)", ".dark &": { bgcolor: "rgba(255,255,255,.05)" } }} />
          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2, position: "relative" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 12, lineHeight: "16px", fontWeight: 650, letterSpacing: "0.06em", textTransform: "uppercase", opacity: 0.8 }}>{today}</Typography>
              <Typography component="h1" sx={{ fontSize: 28, lineHeight: "34px", fontWeight: 800, letterSpacing: "-0.035em", mt: 0.75, overflowWrap: "anywhere" }}>
                {part.en}
                {first ? "," : ""}{" "}
                {first && (
                  <Box component="span" className="serif" sx={{ fontWeight: 400, color: "primary.main" }}>
                    {first}.
                  </Box>
                )}
              </Typography>
              {kn && (
                <Typography lang="kn" className="kn" sx={{ fontSize: 14, lineHeight: "20px", mt: 0.75, opacity: 0.85 }}>
                  {part.kn}! ಇಂದು ಸ್ವಲ್ಪ ಇಂಗ್ಲಿಷ್ ಅಭ್ಯಾಸ ಮಾಡೋಣ.
                </Typography>
              )}
            </Box>
            <ProgressRing value={pct} size={76} stroke={7} label="Daily goal">
              <Box>
                <Typography sx={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, color: "inherit" }}>
                  <CountUp value={pct} />%
                </Typography>
                <Typography sx={{ fontSize: 11, lineHeight: "14px", opacity: 0.8 }}>goal</Typography>
              </Box>
            </ProgressRing>
          </Box>

          <Box sx={{ display: "flex", gap: 1, mt: 2, position: "relative", flexWrap: "wrap" }}>
            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1.5, height: 32, borderRadius: "8px", bgcolor: "background.paper", color: "text.primary" }}>
              <motion.span animate={data.streak ? { scale: [1, 1.15, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.8 }} style={{ display: "inline-flex" }}>
                <LocalFireDepartmentRounded sx={{ fontSize: 18, color: data.streak ? "primary.main" : "text.disabled" }} />
              </motion.span>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{data.streak}-day streak</Typography>
            </Box>
            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1.5, height: 32, borderRadius: "8px", bgcolor: "background.paper", color: "text.primary" }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                {data.activitiesThisWeek} this week
              </Typography>
            </Box>
          </Box>

          <Box sx={{ mt: 2, position: "relative" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, mb: 0.75 }}>
              <Typography sx={{ fontSize: 15, fontWeight: 750 }}>
                Level <CountUp value={data.level} />
              </Typography>
              <Typography sx={{ fontSize: 12.5, opacity: 0.85 }}>
                {data.xp} XP · {data.toNext} to level {data.level + 1}
              </Typography>
            </Box>
            <LinearProgress variant="determinate" value={levelPct} aria-label="Progress to next level" sx={{ height: 8, bgcolor: "rgba(255,255,255,.55)", ".dark &": { bgcolor: "rgba(0,0,0,.3)" }, "& .MuiLinearProgress-bar": { transition: "transform 1s cubic-bezier(0.22,1,0.36,1)" } }} />
          </Box>
        </Box>
      </In>

      {/* Daily speaking mission (hidden if it cannot load) */}
      <Box sx={{ mt: 2, "&:empty": { display: "none" } }}>
        <MissionCard compact />
      </Box>

      {/* Shortcut circles: every practice section */}
      <In i={1}>
        <Box component="nav" aria-label="Practice shortcuts" sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", columnGap: 0.5, rowGap: 1.5, mt: 3, mx: -0.5 }}>
          {SHORTCUTS.map(([href, name]) => {
            const n = nav.find((x) => x.href === href);
            if (!n) return null;
            const count = href === "/mistakes" ? due : href === "/vocabulary" ? data.vocabDue : 0;
            return (
              <ButtonBase key={href} component={Link} href={href} sx={{ flexDirection: "column", gap: 0.75, py: 0.75, borderRadius: "16px", minWidth: 0, "& .MuiTouchRipple-root": { color: "primary.main" } }}>
                <Badge badgeContent={count} color="primary" max={99} overlap="circular" slotProps={{ badge: { "aria-label": `${count} due` } as object }}>
                  <Box sx={{ width: 56, height: 56, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "secondaryContainer.main", color: "primary.main" }}>
                    <n.icon sx={{ fontSize: 24 }} />
                  </Box>
                </Badge>
                <Typography component="span" sx={{ fontSize: 12, lineHeight: "16px", fontWeight: 600, textAlign: "center", color: "text.primary" }}>
                  {name}
                </Typography>
              </ButtonBase>
            );
          })}
        </Box>
      </In>

      {/* Continue + today's plan */}
      <In i={2}>
        <Head title="Continue where you left off" />
        <Box sx={{ borderRadius: "24px", bgcolor: "surfaceContainer", overflow: "hidden" }}>
          <Box sx={{ p: 2.5, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", ".dark &": { bgcolor: "espresso", color: "#f4eee4" }, position: "relative", overflow: "hidden" }}>
            <Box aria-hidden className="serif" sx={{ position: "absolute", right: 8, bottom: -38, fontSize: 130, lineHeight: 1, color: "rgba(226,147,88,.16)", userSelect: "none" }}>
              Aa
            </Box>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#e29358" }}>{data.recommendedLesson ? "Next lesson" : "All lessons mastered"}</Typography>
            {data.recommendedLesson ? (
              <>
                <Typography component="h3" sx={{ fontSize: 24, lineHeight: "30px", fontWeight: 800, letterSpacing: "-0.03em", mt: 0.75, position: "relative" }}>
                  {data.recommendedLesson.title}
                </Typography>
                <Typography className="serif" sx={{ fontSize: 17, color: "text.secondary", mt: 0.5, position: "relative" }}>
                  {label(data.recommendedLesson.level)} · {data.recommendedLesson.topic} · about {data.recommendedLesson.minutes} min
                </Typography>
                <Button component={Link} href={`/learn/${data.recommendedLesson.slug}`} variant="contained" endIcon={<ArrowForwardRounded />} sx={{ mt: 2, position: "relative" }}>
                  Start lesson
                </Button>
              </>
            ) : (
              <>
                <Typography component="h3" sx={{ fontSize: 22, lineHeight: "28px", fontWeight: 800, mt: 0.75, position: "relative" }}>
                  New ones are coming. Keep talking and writing.
                </Typography>
                <Button component={Link} href="/talk" variant="contained" endIcon={<ArrowForwardRounded />} sx={{ mt: 2, position: "relative" }}>
                  Start a conversation
                </Button>
              </>
            )}
          </Box>
          <Box component="nav" aria-label="Today's plan" sx={{ py: 0.5 }}>
            <Row href="/progress" icon={TodayOutlined} title={`About ${data.estMinutesToday} of ${data.dailyTargetMinutes} min today`} text={`Daily goal (estimate) · ${data.masteredLessons} lesson${data.masteredLessons === 1 ? "" : "s"} mastered`} />
            {due > 0 && <Row href="/mistakes" icon={FactCheckOutlined} tone="accent" title={`${due} mistake${due === 1 ? "" : "s"} due`} text="Review them before they stick" />}
            {data.vocabDue > 0 && <Row href="/vocabulary" icon={StyleOutlined} tone="sage" title={`${data.vocabDue} word${data.vocabDue === 1 ? "" : "s"} to review`} text="Flashcards on spaced repetition" />}
            <Row href="/path" icon={RouteOutlined} title={extras.cefr ? `Your level: ${extras.cefr}` : "Find your level"} text={extras.cefr ? "Study plan and mastery map" : "A short level test sets your plan"} />
          </Box>
        </Box>
      </In>

      {/* Tabs + swipeable carousel */}
      <In i={3}>
        <Head title="Play and practise" sub="Swipe the cards" action={{ label: tab === 0 ? "All games" : "All scenes", href: tab === 0 ? "/games" : "/speak" }} />
        <Tabs value={tab} onChange={(_, v: number) => setTab(v)} variant="fullWidth" aria-label="Practice type" sx={{ mb: 1.5, borderBottom: 1, borderColor: "divider", "& .MuiTabs-indicator": { height: 3, borderRadius: "3px 3px 0 0" } }}>
          <Tab label="Games" id="ph-tab-0" aria-controls="ph-panel-0" />
          <Tab label="Role-plays" id="ph-tab-1" aria-controls="ph-panel-1" />
        </Tabs>
        <Box role="tabpanel" id={`ph-panel-${tab}`} aria-labelledby={`ph-tab-${tab}`}>
          <motion.div key={tab} initial={{ opacity: 0, x: tab ? 16 : -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: EASE }}>
            <Carousel slides={tab === 0 ? gameSlides : sceneSlides} loading={tab === 0 ? games.loading : scenes.loading} empty={tab === 0 ? "Games are not available right now." : "Your teacher has not published any role-plays yet."} label={tab === 0 ? "Games" : "Role-plays"} />
          </motion.div>
        </Box>
      </In>

      {/* Milestones */}
      {data.badges.length > 0 && (
        <In i={4}>
          <Head title="Milestones" sub={`${earned} of ${data.badges.length} earned`} action={{ label: "Progress", href: "/progress" }} />
          <Box sx={{ display: "flex", gap: 1, overflowX: "auto", mx: -2, px: 2, pb: 0.5, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
            {data.badges.map((b) => (
              <Box key={b.id} sx={{ flex: "0 0 auto", width: 148, p: 1.5, borderRadius: "16px", bgcolor: b.earned ? "primaryContainer.main" : "surfaceContainer", color: b.earned ? "primaryContainer.contrastText" : "text.primary" }}>
                {b.earned ? <WorkspacePremiumOutlined sx={{ fontSize: 22, color: "primary.main" }} /> : <LockOutlined sx={{ fontSize: 20, color: "text.disabled" }} />}
                <Typography noWrap sx={{ fontSize: 14, fontWeight: 700, mt: 0.5 }}>
                  {b.title}
                </Typography>
                <Typography sx={{ fontSize: 12, lineHeight: "16px", color: b.earned ? "inherit" : "text.secondary", opacity: b.earned ? 0.8 : 1, minHeight: 32, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {b.earned ? "Earned" : b.hint}
                </Typography>
                {!b.earned && <LinearProgress variant="determinate" value={Math.min(100, (b.have / Math.max(1, b.need)) * 100)} aria-label={`${b.title} progress`} sx={{ mt: 1, height: 4 }} />}
              </Box>
            ))}
          </Box>
        </In>
      )}

      <TalkFab />
    </Box>
  );
}
