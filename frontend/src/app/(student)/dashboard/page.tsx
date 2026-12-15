"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import LocalFireDepartmentOutlined from "@mui/icons-material/LocalFireDepartmentOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import StyleOutlined from "@mui/icons-material/StyleOutlined";
import WorkspacePremiumOutlined from "@mui/icons-material/WorkspacePremiumOutlined";
import { CountUp, ProgressRing, Reveal } from "@/components/motion";
import { nav } from "@/components/nav";
import { ErrorRetry, Eyebrow, FeatureTile, LoadingBlock, Panel, Tag, Title } from "@/components/ui";
import { label, useApi } from "@/lib/client";
import { SectionArt } from "@/components/art/SectionArt";
import PhoneHome, { type Today } from "@/components/mobile/PhoneHome";
import MissionCard from "@/components/mission/MissionCard";

type Me = { supportLanguage: "kn" | "en" };

/** Order of the hub tiles; icons and one-liners come from nav.ts so they stay in step with the menu. */
const HUB = ["/talk", "/path", "/classroom", "/library", "/games", "/mistakes", "/speak", "/pronounce", "/write", "/vocabulary", "/translate", "/tutor"];
const tiles = HUB.map((h) => nav.find((n) => n.href === h)).filter((n): n is (typeof nav)[number] => !!n);

function daypart() {
  const h = new Date().getHours();
  if (h < 12) return { en: "Good morning", kn: "ಶುಭೋದಯ" };
  if (h < 17) return { en: "Good afternoon", kn: "ಶುಭ ಮಧ್ಯಾಹ್ನ" };
  return { en: "Good evening", kn: "ಶುಭ ಸಂಜೆ" };
}

/** Fetch a JSON endpoint another feature owns; any failure (404, 503, odd shape) just hides the widget. */
async function soft(path: string): Promise<Record<string, unknown> | null> {
  try {
    const r = await fetch(`/api/v1${path}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j === "object" ? (j as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
const num = (...v: unknown[]) => v.find((x): x is number => typeof x === "number" && Number.isFinite(x));
const str = (...v: unknown[]) => v.find((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 14);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

function useExtras() {
  const [extras, setExtras] = useState<{ due?: number; cefr?: string }>({});
  useEffect(() => {
    let live = true;
    void Promise.all([soft("/mistakes?due=1"), soft("/path")]).then(([m, p]) => {
      if (!live) return;
      const due = m ? num(m.due, m.dueCount, m.count, m.total, Array.isArray(m.items) ? m.items.length : undefined) : undefined;
      const cefr = p ? str(p.cefr, p.level, obj(p.placement).cefr, obj(p.placement).level, obj(p.plan).cefr) : undefined;
      setExtras({ due, cefr });
    });
    return () => {
      live = false;
    };
  }, []);
  return extras;
}

export default function Page() {
  const { data, error, loading, reload } = useApi<Today>("/learning/today");
  const me = useApi<Me>("/me");
  const extras = useExtras();
  const [part] = useState(daypart);
  const [today] = useState(() => new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }));
  const pct = data ? Math.min(100, Math.round((data.estMinutesToday / Math.max(1, data.dailyTargetMinutes)) * 100)) : 0;
  const first = data && data.name !== "Learner" ? data.name.split(" ")[0] : "";
  const kn = me.data?.supportLanguage === "kn";
  // phones and portrait tablets get the Material 3 phone home; desktop keeps the editorial dashboard below
  const phone = useMediaQuery(useTheme().breakpoints.down("md"));

  return (
    <>
      <title>Home · Kalika Loka</title>
      {loading && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && phone && <PhoneHome data={data} first={first} part={part} today={today} kn={kn} extras={extras} />}
      {data && !phone && (
        <Stack spacing={{ xs: 4.5, md: 7 }}>
          {/* Greeting */}
          <Box component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} sx={{ mt: { xs: 1, md: 1.5 }, position: "relative" }}>
            <Box sx={{ position: "absolute", right: 0, top: -8, width: { md: 230, lg: 280 }, display: { xs: "none", md: "block" } }}>
              <SectionArt name="dashboard" />
            </Box>
            <Eyebrow>{today}</Eyebrow>
            <Title variant="h1" component="h1" accent={first ? `${first}.` : "friend."} sx={{ mt: 1.25, overflowWrap: "anywhere" }}>
              {part.en},
            </Title>
            {kn && (
              <Typography lang="kn" className="kn" sx={{ mt: 1.75, fontSize: { xs: 17, md: 19 }, color: "text.secondary" }}>
                {part.kn}! ಇಂದು ಸ್ವಲ್ಪ ಇಂಗ್ಲಿಷ್ ಅಭ್ಯಾಸ ಮಾಡೋಣ.
              </Typography>
            )}
            <Typography color="text.secondary" sx={{ mt: kn ? 0.5 : 1.75, maxWidth: 560, fontSize: { xs: 15, md: 17 } }}>
              Short, regular practice works best. Here is today.
            </Typography>
            {(extras.cefr || (extras.due ?? 0) > 0 || data.vocabDue > 0) && (
              <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 2.5, flexWrap: "wrap" }}>
                {extras.cefr && (
                  <Box component={Link} href="/path" sx={{ textDecoration: "none" }}>
                    <Tag tone="ink">
                      <RouteOutlined sx={{ fontSize: 15 }} /> Your level: {extras.cefr}
                    </Tag>
                  </Box>
                )}
                {(extras.due ?? 0) > 0 && (
                  <Box component={Link} href="/mistakes" sx={{ textDecoration: "none" }}>
                    <Tag tone="accent">
                      <FactCheckOutlined sx={{ fontSize: 15 }} /> {extras.due} mistake{extras.due === 1 ? "" : "s"} due for review
                    </Tag>
                  </Box>
                )}
                {data.vocabDue > 0 && (
                  <Box component={Link} href="/vocabulary" sx={{ textDecoration: "none" }}>
                    <Tag tone="sage">
                      <StyleOutlined sx={{ fontSize: 15 }} /> {data.vocabDue} word{data.vocabDue === 1 ? "" : "s"} to review
                    </Tag>
                  </Box>
                )}
              </Stack>
            )}
          </Box>

          {/* Daily speaking mission (hidden if it cannot load) */}
          <MissionCard />

          {/* Continue + today */}
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Reveal index={1}>
                <Panel tone="espresso" pad={4} sx={{ height: "100%", minHeight: { md: 320 }, display: "flex", flexDirection: "column" }}>
                  <Box aria-hidden sx={{ position: "absolute", right: { xs: -90, md: -50 }, bottom: { xs: -120, md: -120 }, width: 300, height: 300, borderRadius: "50%", border: "1px solid rgba(244,238,228,.12)" }} />
                  <Box aria-hidden className="serif" sx={{ position: "absolute", right: { xs: 8, md: 36 }, bottom: { xs: -48, md: -70 }, fontSize: { xs: 170, md: 250 }, lineHeight: 1, color: "rgba(226,147,88,.16) !important", userSelect: "none" }}>
                    Aa
                  </Box>
                  <Eyebrow color="#e29358 !important">Continue learning</Eyebrow>
                  {data.recommendedLesson ? (
                    <Stack spacing={1.5} sx={{ mt: 1.5, position: "relative", flex: 1 }}>
                      <Typography component="h2" sx={{ fontSize: { xs: 34, md: 46 }, fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1 }}>
                        {data.recommendedLesson.title}
                      </Typography>
                      <Typography className="serif" sx={{ fontSize: { xs: 19, md: 22 }, color: "#cdbdaa !important" }}>
                        {label(data.recommendedLesson.level)} · {data.recommendedLesson.topic} · about {data.recommendedLesson.minutes} min
                      </Typography>
                      <Box sx={{ flex: 1, minHeight: 20 }} />
                      <Button component={Link} href={`/learn/${data.recommendedLesson.slug}`} variant="contained" size="large" endIcon={<ArrowForwardRounded />} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                        Start lesson
                      </Button>
                    </Stack>
                  ) : (
                    <Stack spacing={2} sx={{ mt: 1.5, position: "relative" }}>
                      <Typography component="h2" sx={{ fontSize: { xs: 28, md: 38 }, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
                        Every lesson{" "}
                        <Box component="span" className="serif" sx={{ color: "#e29358 !important" }}>
                          mastered.
                        </Box>
                      </Typography>
                      <Typography sx={{ color: "#cdbdaa !important" }}>New ones are coming. Meanwhile, keep talking and writing.</Typography>
                      <Button component={Link} href="/talk" variant="contained" endIcon={<ArrowForwardRounded />} sx={{ alignSelf: "flex-start" }}>
                        Start a conversation
                      </Button>
                    </Stack>
                  )}
                </Panel>
              </Reveal>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Reveal index={2}>
                <Panel sx={{ height: "100%" }}>
                  <Eyebrow color="text.secondary">Today</Eyebrow>
                  <Stack direction="row" spacing={{ xs: 2.5, sm: 3 }} sx={{ alignItems: "center", mt: 2 }}>
                    <ProgressRing value={pct} size={112} stroke={9} label="Daily goal">
                      <Box>
                        <Typography sx={{ fontSize: 27, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1 }}>
                          <CountUp value={pct} />%
                        </Typography>
                        <Typography className="serif" sx={{ fontSize: 14, color: "text.secondary" }}>
                          of goal
                        </Typography>
                      </Box>
                    </ProgressRing>
                    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                        <motion.span animate={data.streak ? { scale: [1, 1.15, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.8 }} style={{ display: "inline-flex" }}>
                          <LocalFireDepartmentOutlined sx={{ color: data.streak ? "primary.main" : "text.disabled" }} />
                        </motion.span>
                        <Typography sx={{ fontWeight: 750, fontSize: 19, letterSpacing: "-0.02em" }}>
                          {data.streak}-day streak
                        </Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        About {data.estMinutesToday} of {data.dailyTargetMinutes} min today (estimate)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {data.activitiesThisWeek} activities this week
                      </Typography>
                    </Stack>
                  </Stack>

                  <Box sx={{ mt: 3, pt: 2.5, borderTop: 1, borderColor: "divider" }}>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 1 }}>
                      <Typography sx={{ fontWeight: 750, letterSpacing: "-0.02em" }}>
                        Level <CountUp value={data.level} />
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {data.xp} XP · {data.toNext} to level {data.level + 1}
                      </Typography>
                    </Stack>
                    <LinearProgress variant="determinate" value={Math.round((data.intoLevel / Math.max(1, data.levelSize)) * 100)} aria-label="Progress to next level" sx={{ "& .MuiLinearProgress-bar": { transition: "transform 1s cubic-bezier(0.22,1,0.36,1)" } }} />
                    <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 1 }}>
                      {data.masteredLessons} lesson{data.masteredLessons === 1 ? "" : "s"} mastered · XP comes from practice you complete, not from guesses about accuracy.
                    </Typography>
                  </Box>
                </Panel>
              </Reveal>
            </Grid>
          </Grid>

          {/* Hub */}
          <Box>
            <Eyebrow>Everything in one place</Eyebrow>
            <Title variant="h3" component="h2" accent="next?" sx={{ mt: 0.75, mb: 2.5 }}>
              What would you like to do
            </Title>
            <Grid container spacing={{ xs: 1.25, sm: 2 }}>
              {tiles.map((t, i) => (
                <Grid key={t.href} size={{ xs: 6, md: 4, lg: 3 }}>
                  <FeatureTile href={t.href} icon={<t.icon />} title={t.label} text={t.hint} tone={i === 0 ? "espresso" : "paper"} index={i} />
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Badges */}
          <Box>
            <Eyebrow>Milestones</Eyebrow>
            <Title variant="h3" component="h2" accent="badges" sx={{ mt: 0.75, mb: 2.5 }}>
              Your
            </Title>
            <Box sx={{ borderTop: 1, borderColor: "text.primary", display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, 1fr)", lg: "repeat(4, 1fr)" } }}>
              {data.badges.map((b, i) => (
                <Box
                  key={b.id}
                  component={motion.div}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.3 + i * 0.03 }}
                  sx={{
                    py: 2.25,
                    pr: 1.5,
                    pl: { xs: i % 2 ? 1.5 : 0, sm: i % 3 ? 1.5 : 0, lg: i % 4 ? 1.5 : 0 },
                    borderBottom: "1px solid",
                    borderBottomColor: "divider",
                    borderLeft: { xs: i % 2 ? "1px solid" : "none", sm: i % 3 ? "1px solid" : "none", lg: i % 4 ? "1px solid" : "none" },
                    borderLeftColor: "divider",
                    minWidth: 0,
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                    {b.earned ? <WorkspacePremiumOutlined sx={{ color: "primary.main", fontSize: 20 }} /> : <LockOutlined sx={{ color: "text.disabled", fontSize: 17 }} />}
                    <Typography sx={{ fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em", color: b.earned ? "text.primary" : "text.secondary" }} noWrap>
                      {b.title}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, minHeight: { xs: 36, sm: 18 } }}>
                    {b.earned ? "Earned" : b.hint}
                  </Typography>
                  {!b.earned && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.75 }}>
                      <LinearProgress variant="determinate" value={Math.min(100, (b.have / Math.max(1, b.need)) * 100)} aria-label={`${b.title} progress`} sx={{ flex: 1, height: 4 }} />
                      <Typography variant="caption" className="mono" color="text.disabled">
                        {b.have}/{b.need}
                      </Typography>
                    </Stack>
                  )}
                </Box>
              ))}
            </Box>
          </Box>
        </Stack>
      )}
    </>
  );
}
