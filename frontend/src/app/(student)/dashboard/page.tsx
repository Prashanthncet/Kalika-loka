"use client";
import Link from "next/link";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ChatOutlined from "@mui/icons-material/ChatOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import LocalFireDepartmentOutlined from "@mui/icons-material/LocalFireDepartmentOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import MicNoneOutlined from "@mui/icons-material/MicNoneOutlined";
import TranslateOutlined from "@mui/icons-material/TranslateOutlined";
import WorkspacePremiumOutlined from "@mui/icons-material/WorkspacePremiumOutlined";
import { CountUp, Lift, ProgressRing, Reveal } from "@/components/motion";
import { ErrorRetry, LoadingBlock } from "@/components/ui";
import { label, useApi } from "@/lib/client";

type Today = {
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

const quick = [
  { href: "/speak", label: "Speak", icon: MicNoneOutlined, hint: "Practise a conversation" },
  { href: "/tutor", label: "Ask Tutor", icon: ChatOutlined, hint: "Get a correction or explanation" },
  { href: "/translate", label: "Translate", icon: TranslateOutlined, hint: "ಕನ್ನಡ ↔ English" },
  { href: "/write", label: "Write", icon: EditNoteOutlined, hint: "Improve a paragraph" },
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Page() {
  const { data, error, loading, reload } = useApi<Today>("/learning/today");
  const pct = data ? Math.min(100, Math.round((data.estMinutesToday / data.dailyTargetMinutes) * 100)) : 0;
  const first = data && data.name !== "Learner" ? `, ${data.name.split(" ")[0]}` : "";
  return (
    <>
      <title>Dashboard · English Tutor</title>
      {loading && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={3}>
          <Reveal>
            <Typography variant="h2" component="h1">
              {greeting()}
              {first} 👋
            </Typography>
            <Typography color="text.secondary">Short, regular practice works best. Here is today.</Typography>
          </Reveal>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Reveal index={1}>
                <Card sx={{ p: 3, height: "100%", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", position: "relative", overflow: "hidden" }}>
                  <Box aria-hidden sx={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, borderRadius: "50%", bgcolor: "primary.main", opacity: 0.12 }} />
                  <Typography variant="overline">Continue learning</Typography>
                  {data.recommendedLesson ? (
                    <Stack spacing={2} sx={{ mt: 1, position: "relative" }}>
                      <Typography variant="h3" component="h2">
                        {data.recommendedLesson.title}
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <Chip size="small" label={label(data.recommendedLesson.level)} />
                        <Chip size="small" label={`${data.recommendedLesson.minutes} min`} />
                      </Stack>
                      <Button component={Link} href={`/learn/${data.recommendedLesson.slug}`} variant="contained" size="large" sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                        Start lesson
                      </Button>
                    </Stack>
                  ) : (
                    <Typography variant="h4" component="h2" sx={{ mt: 1 }}>
                      You have mastered every available lesson. New ones are coming.
                    </Typography>
                  )}
                </Card>
              </Reveal>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Reveal index={2}>
                <Card sx={{ p: 3, height: "100%" }}>
                  <Stack direction="row" spacing={3} sx={{ alignItems: "center" }}>
                    <ProgressRing value={pct} label="Daily goal">
                      <Box>
                        <Typography variant="h4" component="p">
                          <CountUp value={pct} />%
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          of today
                        </Typography>
                      </Box>
                    </ProgressRing>
                    <Stack spacing={1.25} sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <motion.span animate={data.streak ? { scale: [1, 1.18, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.6 }} style={{ display: "inline-flex" }}>
                          <LocalFireDepartmentOutlined color={data.streak ? "warning" : "disabled"} />
                        </motion.span>
                        <Typography variant="h5" component="p">
                          {data.streak} day{data.streak === 1 ? "" : "s"}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        About {data.estMinutesToday} of {data.dailyTargetMinutes} min (estimate)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {data.activitiesThisWeek} activities this week
                      </Typography>
                    </Stack>
                  </Stack>
                  {data.vocabDue > 0 && (
                    <Button component={Link} href="/vocabulary" variant="tonal" sx={{ mt: 2 }} fullWidth>
                      Review {data.vocabDue} word{data.vocabDue === 1 ? "" : "s"}
                    </Button>
                  )}
                </Card>
              </Reveal>
            </Grid>
          </Grid>

          <Reveal index={3}>
            <Card sx={{ p: 3 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 1.5 }}>
                <Box sx={{ width: 56, height: 56, borderRadius: "50%", bgcolor: "tertiaryContainer.main", color: "tertiaryContainer.contrastText", display: "grid", placeItems: "center", flexShrink: 0 }}>
                  <Typography variant="h4" component="p">
                    <CountUp value={data.level} />
                  </Typography>
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h5" component="h2">
                    Level {data.level}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {data.xp} XP · {data.toNext} XP to level {data.level + 1} · {data.masteredLessons} lesson{data.masteredLessons === 1 ? "" : "s"} mastered
                  </Typography>
                </Box>
              </Stack>
              <LinearProgress variant="determinate" value={Math.round((data.intoLevel / data.levelSize) * 100)} aria-label="Progress to next level" sx={{ height: 10, borderRadius: 5, "& .MuiLinearProgress-bar": { transition: "transform 1s cubic-bezier(0.2,0,0,1)" } }} />
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                XP comes from practice you complete, not from guesses about accuracy.
              </Typography>
            </Card>
          </Reveal>

          <Grid container spacing={2}>
            {quick.map((q, i) => (
              <Grid key={q.href} size={{ xs: 12, sm: 6, lg: 3 }}>
                <Reveal index={4 + i}>
                  <Lift>
                    <Card sx={{ height: "100%" }}>
                      <CardActionArea component={Link} href={q.href} sx={{ p: 2.5, minHeight: 96, height: "100%" }}>
                        <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                          <q.icon color="primary" fontSize="large" />
                          <Box>
                            <Typography variant="h5" component="h3">
                              {q.label}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {q.hint}
                            </Typography>
                          </Box>
                        </Stack>
                      </CardActionArea>
                    </Card>
                  </Lift>
                </Reveal>
              </Grid>
            ))}
          </Grid>

          <Box>
            <Typography variant="h5" component="h2" sx={{ mb: 1.5 }}>
              Badges
            </Typography>
            <Grid container spacing={1.5}>
              {data.badges.map((b, i) => (
                <Grid key={b.id} size={{ xs: 6, sm: 4, md: 3 }}>
                  <Reveal index={i} y={10}>
                    <Card sx={{ p: 2, height: "100%", textAlign: "center", opacity: b.earned ? 1 : 0.7, bgcolor: b.earned ? "secondaryContainer.main" : undefined, color: b.earned ? "secondaryContainer.contrastText" : undefined }}>
                      <motion.div initial={b.earned ? { rotate: -20, scale: 0.6 } : false} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.3 + i * 0.05 }}>
                        {b.earned ? <WorkspacePremiumOutlined color="primary" fontSize="large" /> : <LockOutlined color="disabled" fontSize="large" />}
                      </motion.div>
                      <Typography sx={{ fontWeight: 600 }}>{b.title}</Typography>
                      <Typography variant="caption" color={b.earned ? "inherit" : "text.secondary"}>
                        {b.earned ? "Earned" : `${b.have}/${b.need} · ${b.hint}`}
                      </Typography>
                    </Card>
                  </Reveal>
                </Grid>
              ))}
            </Grid>
          </Box>
        </Stack>
      )}
    </>
  );
}
