"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import { motion } from "motion/react";
import { ErrorRetry, Thinking } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { useStream } from "@/lib/stream";
import { Person, STAGE_ACCENT, STAGE_TEXT } from "./Stage";

export const SUGGESTIONS = [
  "Present perfect vs past simple",
  "How to introduce yourself in an interview",
  "Email etiquette",
  "Asking for help politely",
  "Talking about your hometown",
  "Articles: a, an, the",
];
const LEVELS = ["beginner", "elementary", "intermediate", "advanced"];
type Source = { id: string; title: string; text: string };
type OutlineDone = { id: string; title: string; outline: { type: string; title: string }[] };

/** "New class": topic -> streamed outline -> open the classroom. Optional ?doc=<id> builds from a library text. */
export default function CreateClass({ docId, defaultLevel }: { docId: string | null; defaultLevel?: string }) {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<string>("");
  const [length, setLength] = useState<"short" | "normal">("short");
  const [source, setSource] = useState<Source | null>(null);
  const [sourceNote, setSourceNote] = useState<string | null>(null);
  const s = useStream<OutlineDone>();

  useEffect(() => {
    if (!docId) return;
    let live = true;
    api<Source>(`/library/docs/${encodeURIComponent(docId)}`)
      .then((d) => {
        if (!live) return;
        if (!d?.text || d.text.trim().length < 20) return setSourceNote("That library text is empty, so this will be a normal lesson.");
        setSource(d);
        setTopic((t) => t || d.title);
      })
      .catch((e: ApiError) => live && setSourceNote(e.status === 404 ? "That library text was not found (it may have been deleted). You can still make a lesson from a topic." : "Could not load the library text. You can still make a lesson from a topic."));
    return () => {
      live = false;
    };
  }, [docId]);

  async function go(t = topic) {
    if (t.trim().length < 2) return;
    setTopic(t);
    const d = await s.start("/classroom/lessons", {
      topic: t.trim(),
      level: level || defaultLevel || undefined,
      length,
      ...(source ? { source: { id: source.id, title: source.title, text: source.text.slice(0, 20000) } } : {}),
    });
    if (d?.id) router.push(`/classroom/${d.id}`);
  }

  const partial = s.partial as { title?: string; scenes?: { title?: string }[] } | null;

  // Soft inset surface for chips/inputs: subtle dark-on-light in light mode, white-on-dark in dark mode.
  const soft = { bgcolor: "rgba(0,0,0,.05)", borderColor: "rgba(0,0,0,.1)", ".dark &": { bgcolor: "rgba(255,255,255,.08)", borderColor: "rgba(255,255,255,.2)" } } as const;

  return (
    <Box
      sx={{
        borderRadius: { xs: "24px", md: "32px" },
        bgcolor: "primaryContainer.main",
        color: "primaryContainer.contrastText",
        ".dark &": { bgcolor: "espresso", color: STAGE_TEXT },
        backgroundImage: "radial-gradient(70% 80% at 85% -20%, rgba(226,147,88,.3) 0%, rgba(226,147,88,.07) 50%, transparent 72%)",
        p: { xs: 2.25, sm: 3, md: 4.5 },
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1fr) 240px" }, gap: { xs: 2.5, md: 4 }, alignItems: "center" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: "primary.main" }}>New class</Typography>
          <Typography component="h2" sx={{ fontWeight: 800, fontSize: { xs: 26, md: 36 }, letterSpacing: "-0.035em", lineHeight: 1.05, mt: 0.75, color: "inherit" }}>
            What should we learn <Box component="em" className="serif" sx={{ color: "primary.main", fontWeight: 400 }}>today?</Box>
          </Typography>

          {source && (
            <Alert icon={<DescriptionOutlined />} severity="info" sx={{ mt: 2, ...soft, color: "inherit", "& .MuiAlert-icon": { color: "primary.main" } }} onClose={() => setSource(null)}>
              Building the lesson from “{source.title}” ({source.text.length > 4000 ? "first part of the text" : "the full text"}).
            </Alert>
          )}
          {sourceNote && <Alert severity="warning" sx={{ mt: 2 }} onClose={() => setSourceNote(null)}>{sourceNote}</Alert>}

          <TextField
            fullWidth
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !s.streaming && void go()}
            placeholder="e.g. Present perfect vs past simple"
            aria-label="Lesson topic"
            disabled={s.streaming}
            slotProps={{ htmlInput: { maxLength: 160 } }}
            sx={{ mt: 2.25, "& .MuiInputBase-root": { bgcolor: "#fbf8f2", color: "#1b1511", borderRadius: "16px", fontSize: 17, minHeight: 56 }, "& fieldset": { border: "none" } }}
          />
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mt: 1.5 }}>
            {SUGGESTIONS.map((x) => (
              <Box
                key={x}
                component="button"
                type="button"
                disabled={s.streaming}
                onClick={() => setTopic(x)}
                sx={{ all: "unset", cursor: "pointer", px: 1.5, minHeight: 36, display: "inline-flex", alignItems: "center", borderRadius: 100, fontSize: 13.5, fontWeight: 600, color: topic === x ? "#24160f" : "inherit", bgcolor: topic === x ? STAGE_ACCENT : "rgba(0,0,0,.05)", border: "1px solid", borderColor: topic === x ? "transparent" : "rgba(0,0,0,.1)", ".dark &": topic === x ? {} : { bgcolor: "rgba(255,255,255,.08)", borderColor: "rgba(255,255,255,.12)" }, transition: "background 150ms", "&:hover": { bgcolor: topic === x ? STAGE_ACCENT : "rgba(0,0,0,.09)" }, "&:focus-visible": { outline: `2px solid ${STAGE_ACCENT}` } }}
              >
                {x}
              </Box>
            ))}
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2.5, alignItems: { sm: "center" } }}>
            <TextField
              select
              size="small"
              label="Level"
              value={level || defaultLevel || "beginner"}
              onChange={(e) => setLevel(e.target.value)}
              disabled={s.streaming}
              sx={{ width: { xs: "100%", sm: 170 }, flexShrink: 0, "& .MuiInputBase-root": { ...soft, color: "inherit", minHeight: 44 }, "& .MuiInputLabel-root": { color: "text.secondary" }, "& fieldset": { borderColor: "transparent" }, "& .MuiSvgIcon-root": { color: "text.secondary" } }}
            >
              {LEVELS.map((l) => (
                <MenuItem key={l} value={l} sx={{ textTransform: "capitalize" }}>{l}</MenuItem>
              ))}
            </TextField>
            <ToggleButtonGroup exclusive value={length} onChange={(_, v) => v && setLength(v)} disabled={s.streaming} aria-label="Lesson length" sx={{ "& .MuiToggleButtonGroup-grouped": { color: "text.secondary", border: "1px solid !important", borderColor: "rgba(0,0,0,.14) !important", ".dark &": { borderColor: "rgba(255,255,255,.2) !important" }, borderRadius: "100px !important", px: 2, minHeight: 44, mr: 0.75, textTransform: "none" }, "& .Mui-selected": { bgcolor: "rgba(226,147,88,.22) !important", color: "inherit !important" } }}>
              <ToggleButton value="short">Short · 4 scenes</ToggleButton>
              <ToggleButton value="normal">Normal · 6 scenes</ToggleButton>
            </ToggleButtonGroup>
            <Box sx={{ flex: 1, display: { xs: "none", sm: "block" } }} />
            <Button variant="contained" size="large" startIcon={<AutoAwesomeRounded />} onClick={() => go()} disabled={s.streaming || topic.trim().length < 2} sx={{ minHeight: 50, px: 3 }}>
              Start class
            </Button>
          </Stack>

          {s.streaming && (
            <Box sx={{ mt: 2.5, "& .MuiTypography-caption": { color: "text.secondary" } }}>
              <Thinking label="Ms. Kavya is planning the lesson" note="Runs on this computer: the plan takes about 15–30 s, then each scene is written when you reach it." />
              {partial?.title && (
                <Box component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} sx={{ mt: 2, pl: 2, borderLeft: `2px solid ${STAGE_ACCENT}` }}>
                  <Typography className="serif" sx={{ fontSize: 22 }}>{partial.title}</Typography>
                  {(partial.scenes ?? []).filter((x) => x?.title).map((x, i) => (
                    <Typography key={i} component={motion.p} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} sx={{ fontSize: 14.5, color: "text.secondary", m: 0 }}>
                      {i + 1}. {x.title}
                    </Typography>
                  ))}
                </Box>
              )}
            </Box>
          )}
          {s.error && <Box sx={{ mt: 2 }}><ErrorRetry error={s.error} onRetry={() => go()} /></Box>}
        </Box>

        <Box sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column", alignItems: "center", gap: 2 }}>
          <Person who="teacher" size={84} speaking={s.streaming} adaptive />
          <Stack direction="row" spacing={2}>
            <Person who="arjun" size={52} adaptive />
            <Person who="meera" size={52} adaptive />
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
