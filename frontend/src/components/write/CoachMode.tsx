"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import MicRounded from "@mui/icons-material/MicRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import MicConsent from "@/components/talk/MicConsent";
import { ErrorRetry, Eyebrow, LoadingBlock, Panel, Tag, Thinking } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import { useStream } from "@/lib/stream";
import { useVoiceTurn } from "@/lib/voice";
import { EditorialNote, WritingSurface } from "./Surface";

type Stage = "blank" | "outline" | "draft" | "revision";
type Reply = { focus: string; step: string; question: string; note: { original: string; suggestion: string; why: string } | null; praise: string; stage?: Stage; refused?: boolean };
type Session = { id: string; task: string; taskTitle: string; target: number; topic: string; stage: Stage; drafts: { version: number; text: string; words: number; stage: Stage; at: string }[]; turns: { role: "user" | "assistant"; text: string; data: Reply | null; at: string }[] };
type Index = { tasks: { id: string; title: string; brief: string; target: number }[]; sessions: { id: string; task: string; taskTitle: string; topic: string; stage: Stage; words: number; updatedAt: string }[] };

const STAGES: { id: Stage; label: string }[] = [
  { id: "blank", label: "Blank page" },
  { id: "outline", label: "Outline" },
  { id: "draft", label: "Draft" },
  { id: "revision", label: "Revision" },
];
const PLACEHOLDER: Record<Stage, string> = {
  blank: "Start with notes. Bullet points are fine…",
  outline: "Turn your notes into sentences…",
  draft: "Keep writing. The coach will look at the whole piece…",
  revision: "Make the change the coach suggested, then ask for the next step…",
};

function StageTrack({ stage }: { stage: Stage }) {
  const at = STAGES.findIndex((s) => s.id === stage);
  return (
    <Stack direction="row" sx={{ alignItems: "center", gap: { xs: 0.75, sm: 1 }, flexWrap: "wrap" }} aria-label={`Stage: ${STAGES[at]?.label}`}>
      {STAGES.map((s, i) => (
        <Stack key={s.id} direction="row" sx={{ alignItems: "center", gap: { xs: 0.75, sm: 1 } }}>
          <Box
            sx={{
              px: 1.25,
              height: 28,
              display: "inline-flex",
              alignItems: "center",
              borderRadius: 100,
              fontSize: 12.5,
              fontWeight: 700,
              border: "1px solid",
              borderColor: i === at ? "primary.main" : "divider",
              bgcolor: i === at ? "primary.main" : i < at ? "sage.soft" : "transparent",
              color: i === at ? "#fff" : i < at ? "sage.main" : "text.disabled",
              transition: "all 300ms",
            }}
          >
            {s.label}
          </Box>
          {i < STAGES.length - 1 && <Box aria-hidden sx={{ width: { xs: 6, sm: 14 }, height: "1px", bgcolor: "divider" }} />}
        </Stack>
      ))}
    </Stack>
  );
}

/** The coach's note for one round, styled as an editor's margin note. */
function CoachCard({ r, live, round }: { r: Partial<Reply>; live?: boolean; round?: number }) {
  return (
    <Panel tone={r.refused ? "sand" : "paper"} pad={2.75} sx={{ borderLeft: "3px solid", borderLeftColor: r.refused ? "primary.main" : "sage.main" }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}>
        <Eyebrow>{live ? "Coach is writing…" : round ? `Round ${round}` : "Your coach"}</Eyebrow>
        {r.stage && <Tag>{STAGES.find((s) => s.id === r.stage)?.label}</Tag>}
      </Stack>
      {r.focus && <Typography sx={{ fontWeight: 800, fontSize: { xs: 22, md: 24 }, letterSpacing: "-0.03em", lineHeight: 1.15, mt: 1 }}>{r.focus}</Typography>}
      {r.praise && (
        <Typography className="serif" sx={{ fontSize: 19, mt: 1, color: "text.secondary", lineHeight: 1.35 }}>
          {r.praise}
        </Typography>
      )}
      {r.step && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="overline" color="primary.main">
            Your one next step
          </Typography>
          <Typography sx={{ fontSize: 17, lineHeight: 1.55 }}>{r.step}</Typography>
        </Box>
      )}
      {r.note && (r.note.why || r.note.original) && (
        <Box sx={{ mt: 1.5 }}>
          <EditorialNote note={{ original: r.note.original, suggestion: r.note.suggestion, why: r.note.why || "" }} label="In your text" />
        </Box>
      )}
      {r.question && (
        <Box sx={{ mt: 2, p: 1.75, borderRadius: "14px", bgcolor: "surfaceContainer" }}>
          <Typography variant="overline" color="text.secondary">
            Think about
          </Typography>
          <Typography sx={{ fontWeight: 600 }}>{r.question}</Typography>
        </Box>
      )}
    </Panel>
  );
}

function Picker({ onOpen }: { onOpen: (id: string) => void }) {
  const idx = useApi<Index>("/writing/coach");
  const [task, setTask] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  async function start() {
    if (!task) return;
    setBusy(true);
    setError(null);
    try {
      const s = await api<Session>("/writing/coach", { method: "POST", json: { task, topic } });
      onOpen(s.id);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    await api(`/writing/coach/${id}`, { method: "DELETE" }).catch(() => null);
    void idx.reload();
  }
  if (idx.loading) return <LoadingBlock rows={2} />;
  if (idx.error) return <ErrorRetry error={idx.error} onRetry={idx.reload} />;
  const d = idx.data!;
  return (
    <Stack spacing={4}>
      <Box>
        <Eyebrow>Step 1 · Choose a task</Eyebrow>
        <Grid container spacing={1.5} sx={{ mt: 1 }}>
          {d.tasks.map((t, i) => {
            const on = task === t.id;
            return (
              <Grid key={t.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <ButtonBase
                  component={motion.button}
                  nativeButton
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => setTask(t.id)}
                  aria-pressed={on}
                  sx={{ display: "block", width: "100%", height: "100%", textAlign: "left", p: 2.5, borderRadius: "20px", border: "1.5px solid", borderColor: on ? "primary.main" : "divider", bgcolor: on ? "primaryContainer.main" : "surfaceContainerLow", color: on ? "primaryContainer.contrastText" : "text.primary", transition: "all 200ms", "&:hover": { borderColor: on ? "primary.main" : "text.secondary" }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 } }}
                >
                  <Typography sx={{ fontWeight: 800, fontSize: 18, letterSpacing: "-0.02em" }}>{t.title}</Typography>
                  <Typography variant="body2" sx={{ mt: 0.5, color: on ? "inherit" : "text.secondary", opacity: on ? 0.85 : 1 }}>
                    {t.brief}
                  </Typography>
                  <Typography variant="caption" sx={{ display: "block", mt: 1, opacity: 0.7 }}>
                    about {t.target} words
                  </Typography>
                </ButtonBase>
              </Grid>
            );
          })}
        </Grid>
      </Box>
      <AnimatePresence>
        {task && (
          <Stack component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} spacing={2} sx={{ maxWidth: 640 }}>
            <Eyebrow>Step 2 · Context (optional)</Eyebrow>
            <TextField label="What is it about?" placeholder="e.g. leave for my sister's wedding, 12–14 March" value={topic} onChange={(e) => setTopic(e.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} />
            {error && <ErrorRetry error={error} />}
            <Button variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={start} disabled={busy} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
              Start with the coach
            </Button>
          </Stack>
        )}
      </AnimatePresence>
      {d.sessions.length > 0 && (
        <Box>
          <Eyebrow>Continue where you left off</Eyebrow>
          <Stack sx={{ mt: 1, borderTop: "1px solid", borderColor: "divider" }}>
            {d.sessions.map((s) => (
              <Stack key={s.id} direction="row" sx={{ alignItems: "center", gap: 1.5, py: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                <ButtonBase onClick={() => onOpen(s.id)} sx={{ flex: 1, minWidth: 0, justifyContent: "flex-start", textAlign: "left", py: 1, borderRadius: "12px", gap: 1.5, flexWrap: "wrap" }}>
                  <Typography sx={{ fontWeight: 700 }}>{s.taskTitle}</Typography>
                  {s.topic && (
                    <Typography color="text.secondary" noWrap sx={{ minWidth: 0, maxWidth: { xs: "100%", sm: 320 } }}>
                      {s.topic}
                    </Typography>
                  )}
                  <Tag>{STAGES.find((x) => x.id === s.stage)?.label}</Tag>
                  <Typography variant="caption" color="text.secondary">
                    {s.words} words · {new Date(s.updatedAt).toLocaleDateString()}
                  </Typography>
                </ButtonBase>
                <IconButton onClick={() => remove(s.id)} aria-label={`Delete ${s.taskTitle} session`}>
                  <DeleteOutline />
                </IconButton>
              </Stack>
            ))}
          </Stack>
        </Box>
      )}
    </Stack>
  );
}

function Workspace({ id, onBack }: { id: string; onBack: () => void }) {
  const sess = useApi<Session>(`/writing/coach/${id}`);
  const [draft, setDraft] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const s = useStream<Reply & { version?: number }>();
  // Speak the question instead of typing it: language is detected, and listening stops when you stop talking.
  const me = useApi<{ audioConsent: boolean }>("/me");
  const [consent, setConsent] = useState<boolean | null>(null);
  const [askConsent, setAskConsent] = useState(false);
  const voice = useVoiceTurn({ onFinal: (t) => setMessage((m) => (m.trim() ? `${m.trim()} ${t}` : t).slice(0, 600)) });
  function micClick() {
    if (voice.listening) return voice.stop();
    if (!(consent ?? me.data?.audioConsent)) return setAskConsent(true);
    void voice.start();
  }

  if (sess.loading && !sess.data) return <LoadingBlock rows={3} />;
  if (sess.error) return <ErrorRetry error={sess.error} onRetry={sess.reload} />;
  const data = sess.data!;
  const text = draft ?? data.drafts[data.drafts.length - 1]?.text ?? "";
  const rounds = data.turns.filter((t) => t.role === "assistant" && t.data);
  const latest = rounds[rounds.length - 1]?.data ?? null;
  const earlier = rounds.slice(0, -1).reverse();

  async function ask() {
    const done = await s.start(`/writing/coach/${id}/turn`, { draft: text, message });
    if (done) {
      setMessage("");
      await sess.reload();
      s.reset();
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between", alignItems: { md: "center" }, gap: 2 }}>
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, minWidth: 0 }}>
          <IconButton onClick={onBack} aria-label="All writing tasks" sx={{ ml: -1 }}>
            <ArrowBackRounded />
          </IconButton>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 22, letterSpacing: "-0.03em" }}>{data.taskTitle}</Typography>
            {data.topic && (
              <Typography variant="body2" color="text.secondary" noWrap>
                {data.topic}
              </Typography>
            )}
          </Box>
        </Stack>
        <StageTrack stage={(s.data?.stage as Stage) ?? data.stage} />
      </Stack>

      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={2}>
            <WritingSurface
              value={text}
              onChange={setDraft}
              target={data.target}
              placeholder={PLACEHOLDER[data.stage]}
              maxLength={6000}
              minRows={12}
              label={`Your ${data.taskTitle.toLowerCase()}`}
              footer={
                data.drafts.length > 0 ? (
                  <Button size="small" startIcon={<HistoryRounded />} onClick={() => setShowHistory((v) => !v)} aria-expanded={showHistory}>
                    {data.drafts.length} {data.drafts.length === 1 ? "version" : "versions"}
                  </Button>
                ) : null
              }
            />
            <AnimatePresence>
              {showHistory && (
                <Box component={motion.div} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} sx={{ overflow: "hidden" }}>
                  <Panel tone="sand" pad={2}>
                    <Eyebrow>Draft history</Eyebrow>
                    <Stack sx={{ mt: 1 }}>
                      {[...data.drafts].reverse().map((d) => (
                        <Stack key={d.version} direction="row" sx={{ alignItems: "center", gap: 1.5, py: 1, borderTop: "1px solid", borderColor: "divider" }}>
                          <Typography className="serif" sx={{ fontSize: 20, color: "primary.main", width: 34 }}>
                            v{d.version}
                          </Typography>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" noWrap>
                              {d.text}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {d.words} words · {STAGES.find((x) => x.id === d.stage)?.label} · {new Date(d.at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                            </Typography>
                          </Box>
                          <Button size="small" onClick={() => setDraft(d.text)}>
                            Restore
                          </Button>
                        </Stack>
                      ))}
                    </Stack>
                  </Panel>
                </Box>
              )}
            </AnimatePresence>
            <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, alignItems: { sm: "flex-start" } }}>
              <TextField
                size="small"
                label="Ask the coach (optional)"
                placeholder="e.g. How do I end this politely?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !s.streaming && (text.trim() || message.trim()) && void ask()}
                sx={{ flex: 1, minWidth: 0 }}
                slotProps={{
                  htmlInput: { maxLength: 600 },
                  input: {
                    endAdornment: voice.supported ? (
                      <InputAdornment position="end">
                        <IconButton onClick={micClick} disabled={s.streaming || voice.transcribing} aria-label={voice.listening ? "Stop and add to your question" : "Speak your question"} edge="end" sx={{ width: 44, height: 44, color: voice.listening ? "primary.contrastText" : "text.secondary", bgcolor: voice.listening ? "primary.main" : "transparent", "&:hover": { bgcolor: voice.listening ? "primary.dark" : "surfaceContainerHigh" } }}>
                          {voice.listening ? <StopRounded /> : <MicRounded />}
                        </IconButton>
                      </InputAdornment>
                    ) : undefined,
                  },
                }}
                helperText={voice.listening ? "Listening… speak English, ಕನ್ನಡ or తెలుగు" : voice.transcribing ? "Understanding you…" : undefined}
              />
              <Button variant="contained" size="large" onClick={ask} disabled={s.streaming || (!text.trim() && !message.trim())} sx={{ flexShrink: 0 }}>
                {s.streaming ? "Coach is reading…" : "Get my next step"}
              </Button>
            </Stack>
            {voice.error && (
              <Alert severity="warning" onClose={() => voice.setError(null)}>
                {voice.error}
              </Alert>
            )}
            <MicConsent
              open={askConsent}
              onClose={() => setAskConsent(false)}
              onAllowed={() => {
                setConsent(true);
                setAskConsent(false);
                void voice.start();
              }}
              onError={(m) => voice.setError(m)}
            />
            <Typography variant="caption" color="text.secondary">
              The coach will not write it for you. It finds the one thing that matters most right now and asks a question to get you there. Each request saves a version.
            </Typography>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={2}>
            {s.streaming && !s.partial?.focus && <Thinking label="Reading your draft" note="The coach runs on this computer; a reply takes about 20–40 seconds." />}
            {s.error && <ErrorRetry error={s.error} onRetry={ask} />}
            <AnimatePresence mode="popLayout">
              {s.streaming && s.partial?.focus ? (
                <motion.div key="live" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <CoachCard r={s.partial} live />
                </motion.div>
              ) : latest ? (
                <motion.div key={rounds.length} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <CoachCard r={latest} round={rounds.length > 1 ? rounds.length : undefined} />
                </motion.div>
              ) : null}
            </AnimatePresence>
            {earlier.length > 0 && (
              <Box>
                <Eyebrow color="text.secondary">Earlier rounds</Eyebrow>
                <Stack sx={{ mt: 1 }}>
                  {earlier.map((t, i) => (
                    <Box key={i} sx={{ py: 1.25, borderTop: "1px solid", borderColor: "divider" }}>
                      <Typography sx={{ fontWeight: 700 }}>{t.data?.focus}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t.data?.step}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}

/** Socratic coach: pick a task, write, get ONE next step per round. */
export default function CoachMode() {
  const [open, setOpen] = useState<string | null>(null);
  return open ? <Workspace key={open} id={open} onBack={() => setOpen(null)} /> : <Picker onOpen={setOpen} />;
}
