"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import { motion } from "motion/react";
import CreateClass from "@/components/classroom/CreateClass";
import DebateRoom from "@/components/classroom/Debate";
import { EmptyState, ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Tag } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { api, useApi } from "@/lib/client";

type LessonCard = { id: string; title: string; topic: string; level: string; status: string; scenes: number; ready: number; sceneTypes: string[]; progress: number; sourceTitle?: string; updatedAt: string };
const TYPE_DOT: Record<string, string> = { slide: "primary.main", whiteboard: "sage.main", quiz: "#c9a227", discussion: "#8a5a7a" };

function Library() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "debate" ? "debate" : "lessons";
  const docId = params.get("doc");
  const list = useApi<{ lessons: LessonCard[] }>("/classroom/lessons");
  const me = useApi<{ level: string }>("/me");

  async function remove(id: string) {
    if (!confirm("Delete this class? Its saved scenes will be removed.")) return;
    await api(`/classroom/lessons/${id}`, { method: "DELETE" }).catch(() => {});
    void list.reload();
  }

  return (
    <>
      <title>AI Classroom · Kalika Loka</title>
      <PageHeader art={<SectionArt name="classroom" />}
        eyebrow="AI Classroom"
        title="A class that waits"
        accent="for you"
        subtitle="Ms. Kavya teaches, Arjun and Meera ask the questions you were too shy to ask, and you can raise your hand any time. Everything runs on this computer, so each scene takes about 20–40 seconds to write: you'll see it appear as it's written."
      />
      <Tabs value={tab} onChange={(_, v) => router.replace(v === "debate" ? "/classroom?tab=debate" : "/classroom", { scroll: false })} sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}>
        <Tab value="lessons" label="Lessons" />
        <Tab value="debate" label="Debate" />
      </Tabs>

      {tab === "debate" ? (
        <DebateRoom />
      ) : (
        <>
          <CreateClass docId={docId} defaultLevel={me.data?.level} />
          <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", mt: { xs: 4, md: 6 }, mb: 2 }}>
            <Box>
              <Eyebrow color="text.secondary">Your classes</Eyebrow>
              <Typography variant="h4" component="h2">Saved <em>lessons</em></Typography>
            </Box>
            {list.data && <Typography color="text.secondary" sx={{ fontSize: 14 }}>{list.data.lessons.length} saved</Typography>}
          </Stack>
          {list.error && <ErrorRetry error={list.error} onRetry={list.reload} />}
          {list.loading && !list.data && <LoadingBlock rows={2} />}
          {list.data && !list.data.lessons.length && <EmptyState title="No classes yet" text="Pick a suggestion above and press Start class. Your lessons are saved here so you can replay them instantly." />}
          {!!list.data?.lessons.length && (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(3, 1fr)" }, gap: 2 }}>
              {list.data.lessons.map((l, i) => (
                <Box key={l.id} component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -4 }}>
                  <Card sx={{ p: 2.5, height: "100%", display: "flex", flexDirection: "column", position: "relative", "&:hover": { boxShadow: "0 30px 60px -36px rgba(60,35,15,.55)" } }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 1.5 }}>
                      {l.sceneTypes.map((t, k) => (
                        <Box key={k} title={t} sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: TYPE_DOT[t] ?? "divider", opacity: k < l.ready ? 1 : 0.3 }} />
                      ))}
                      <Box sx={{ flex: 1 }} />
                      <Tag tone={l.status === "finished" ? "sage" : l.status === "in_progress" ? "accent" : "line"} sx={{ height: 24, fontSize: 12 }}>
                        {l.status === "finished" ? "Finished" : l.status === "in_progress" ? `Scene ${l.progress + 1} of ${l.scenes}` : "New"}
                      </Tag>
                    </Stack>
                    <Typography component={Link} href={`/classroom/${l.id}`} sx={{ fontWeight: 750, fontSize: 18, letterSpacing: "-0.02em", lineHeight: 1.25, color: "text.primary", textDecoration: "none", "&::after": { content: '""', position: "absolute", inset: 0 } }}>
                      {l.title}
                    </Typography>
                    <Typography className="serif" color="text.secondary" sx={{ fontSize: 16, mt: 0.5 }}>
                      {l.sourceTitle ? `from “${l.sourceTitle}”` : l.topic}
                    </Typography>
                    <Box sx={{ flex: 1 }} />
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 2 }}>
                      <Box sx={{ flex: 1 }}>
                        <LinearProgress variant="determinate" value={(l.ready / Math.max(1, l.scenes)) * 100} sx={{ height: 5, borderRadius: 5, bgcolor: "surfaceContainer" }} />
                        <Typography variant="caption" color="text.secondary">
                          {l.ready}/{l.scenes} scenes saved · <span style={{ textTransform: "capitalize" }}>{l.level}</span>
                        </Typography>
                      </Box>
                      <IconButton aria-label={`Delete ${l.title}`} onClick={() => remove(l.id)} sx={{ position: "relative", zIndex: 1, width: 44, height: 44, color: "text.disabled" }}>
                        <DeleteOutlineRounded fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Card>
                </Box>
              ))}
            </Box>
          )}
        </>
      )}
    </>
  );
}

export default function ClassroomPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={2} />}>
      <Library />
    </Suspense>
  );
}
