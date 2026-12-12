"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import Correction, { TutorResult } from "@/components/Correction";
import { EmptyState, ErrorRetry, Eyebrow, PageHeader, Panel, Thinking } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { api, useApi } from "@/lib/client";
import { useStream } from "@/lib/stream";

type Mode = "correct" | "explain" | "questions" | "free";
const MODES: { v: Mode; l: string; hint: string; starters: string[] }[] = [
  { v: "correct", l: "Correct my sentence", hint: "Type a sentence you want checked", starters: ["Yesterday I go to college by bus.", "She don't like coffee.", "I am having two brothers."] },
  { v: "explain", l: "Explain a concept", hint: "e.g. When do I use 'the'?", starters: ["When do I use 'the'?", "What is the present perfect?", "Since or for?"] },
  { v: "questions", l: "Ask me questions", hint: "Say 'start' to get a practice question", starters: ["start", "Ask me about my college", "Interview questions, please"] },
  { v: "free", l: "Free conversation", hint: "Chat about anything", starters: ["Let's talk about cricket.", "I want to practise small talk.", "What should I cook tonight?"] },
];

type Msg = { role: "user" | "assistant"; text: string; data?: TutorResult; degraded?: boolean };
type Sessions = { sessions: { id: string; title: string; mode: string }[] };
type Final = { sessionId: string; degraded: boolean; result: TutorResult };

function UserBubble({ text }: { text: string }) {
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      sx={{ alignSelf: "flex-end", maxWidth: { xs: "88%", sm: "75%" }, px: 2.25, py: 1.25, borderRadius: "22px 22px 6px 22px", bgcolor: "ink", color: "background.default", overflowWrap: "anywhere", fontSize: 15.5, lineHeight: 1.55 }}
    >
      {text}
    </Box>
  );
}

/** The reply as the model writes it: text first, then the corrected sentence when it arrives. */
function LiveReply({ partial }: { partial: Partial<TutorResult> | null }) {
  const reply = typeof partial?.reply === "string" ? partial.reply : "";
  return (
    <Panel pad={2.5} sx={{ bgcolor: "surfaceContainerLow" }}>
      {!reply ? (
        <Thinking label="Tutor is thinking" note="Runs on this computer, so words start in a few seconds." />
      ) : (
        <Stack spacing={1.5} aria-live="polite">
          <Eyebrow color="text.disabled">Writing…</Eyebrow>
          <Typography sx={{ fontSize: 15.5 }}>
            {reply}
            <Box component="span" aria-hidden sx={{ display: "inline-block", width: "2px", height: "1.05em", ml: "2px", verticalAlign: "-0.15em", bgcolor: "primary.main", animation: "kl-caret 1s steps(2) infinite", "@keyframes kl-caret": { "50%": { opacity: 0 } } }} />
          </Typography>
          {typeof partial?.corrected === "string" && partial.corrected && (
            <Box sx={{ pl: 1.5, borderLeft: 2, borderColor: "sage.main" }}>
              <Typography variant="caption" color="text.secondary">
                Corrected
              </Typography>
              <Typography sx={{ fontWeight: 600 }}>{partial.corrected}</Typography>
            </Box>
          )}
        </Stack>
      )}
    </Panel>
  );
}

export default function Page() {
  const [mode, setMode] = useState<Mode>("correct");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const s = useStream<Final>();
  const sessions = useApi<Sessions>("/tutor/sessions");
  const end = useRef<HTMLDivElement>(null);
  const lastSent = useRef("");
  const live = s.partial as Partial<TutorResult> | null;
  const current = MODES.find((m) => m.v === mode)!;

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs.length, s.streaming, !!live?.reply]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(message = text) {
    if (!message.trim() || s.streaming) return;
    lastSent.current = message;
    setText("");
    setMsgs((m) => (m.at(-1)?.role === "user" && m.at(-1)?.text === message ? m : [...m, { role: "user", text: message }]));
    const r = await s.start("/tutor/chat/stream", { sessionId, mode, message });
    if (!r) return;
    setSessionId(r.sessionId);
    setMsgs((m) => [...m, { role: "assistant", text: r.result.reply, data: r.result, degraded: r.degraded }]);
    void sessions.reload();
  }

  async function open(id: string) {
    const x = await api<{ id: string; mode: Mode; turns: { role: "user" | "assistant"; text: string; data?: TutorResult }[] }>(`/tutor/sessions/${id}`);
    s.reset();
    setSessionId(x.id);
    setMode(MODES.some((m) => m.v === x.mode) ? x.mode : "free");
    setMsgs(x.turns.map((t) => ({ role: t.role, text: t.text, data: t.data })));
  }

  function fresh() {
    s.reset();
    setSessionId(undefined);
    setMsgs([]);
  }

  const recent = sessions.data?.sessions.slice(0, 8) ?? [];

  return (
    <>
      <title>AI tutor · Kalika Loka</title>
      <PageHeader art={<SectionArt name="tutor" />}
        eyebrow="AI tutor"
        title="Ask, practise,"
        accent="get it explained."
        subtitle="Corrections come with the reason, a more natural way to say it and one small thing to try next."
        action={
          <Button variant="outlined" startIcon={<AddRounded />} onClick={fresh}>
            New chat
          </Button>
        }
      />
      <Grid container spacing={{ xs: 3, lg: 5 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2.5}>
            <ToggleButtonGroup exclusive value={mode} onChange={(_, v) => v && setMode(v)} aria-label="Tutor mode">
              {MODES.map((m) => (
                <ToggleButton key={m.v} value={m.v}>
                  {m.l}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            <Stack spacing={2} sx={{ minHeight: { md: 280 } }}>
              {msgs.length === 0 && !s.streaming && (
                <EmptyState
                  title={current.hint}
                  text="Or start with one of these:"
                  action={
                    <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", justifyContent: "center" }}>
                      {current.starters.map((t) => (
                        <Button key={t} variant="tonal" size="small" onClick={() => send(t)}>
                          {t}
                        </Button>
                      ))}
                    </Stack>
                  }
                />
              )}
              {msgs.map((m, i) =>
                m.role === "user" ? (
                  <UserBubble key={i} text={m.text} />
                ) : m.data ? (
                  <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                    <Correction r={m.data} degraded={m.degraded} />
                  </motion.div>
                ) : (
                  <Panel key={i} pad={2.5}>
                    <Typography>{m.text}</Typography>
                  </Panel>
                ),
              )}
              {s.streaming && <LiveReply partial={live} />}
              {s.error && <ErrorRetry error={s.error} onRetry={() => send(lastSent.current)} />}
              <div ref={end} />
            </Stack>

            <Box sx={{ position: "sticky", bottom: { xs: "calc(84px + env(safe-area-inset-bottom))", md: 16 }, zIndex: 2, pt: 1 }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "flex-end", p: 0.75, pl: 0.5, borderRadius: "26px", border: 1, borderColor: "divider", bgcolor: "paperRaised", boxShadow: "0 24px 48px -30px rgba(60,35,15,.45)", "& .MuiOutlinedInput-root": { bgcolor: "transparent" }, "& .MuiOutlinedInput-notchedOutline": { border: "0 !important" } }}
              >
                <TextField
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={current.hint}
                  multiline
                  maxRows={4}
                  slotProps={{ htmlInput: { maxLength: 1000, "aria-label": "Message to tutor" } }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                />
                <IconButton onClick={() => send()} disabled={s.streaming || !text.trim()} aria-label="Send" sx={{ flexShrink: 0, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" }, width: 48, height: 48 }}>
                  <ArrowUpwardRounded />
                </IconButton>
              </Stack>
            </Box>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5} sx={{ position: { lg: "sticky" }, top: { lg: 88 } }}>
            {recent.length > 0 && (
              <Panel pad={2.5}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
                  <HistoryRounded sx={{ fontSize: 18, color: "text.secondary" }} />
                  <Eyebrow color="text.secondary">Recent chats</Eyebrow>
                </Stack>
                <Stack>
                  {recent.map((r) => (
                    <Button key={r.id} onClick={() => open(r.id)} color="inherit" sx={{ justifyContent: "flex-start", textAlign: "left", borderRadius: "12px", px: 1.25, mx: -1.25, fontWeight: r.id === sessionId ? 750 : 550, bgcolor: r.id === sessionId ? "surfaceContainer" : undefined }}>
                      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.title || "Chat"}
                      </Box>
                    </Button>
                  ))}
                </Stack>
              </Panel>
            )}
            <Panel tone="espresso" pad={2.5}>
              <Eyebrow color="#e29358 !important">How it works</Eyebrow>
              <Typography sx={{ mt: 1, fontSize: 19, fontWeight: 750, letterSpacing: "-0.02em", lineHeight: 1.25 }}>
                A private tutor that runs <span className="serif" style={{ fontWeight: 400 }}>on this computer.</span>
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: "#cdbdaa !important" }}>
                Replies appear as they are written. A grammar checker double-checks the tutor when it is running. Mistakes you make are saved to your Mistake book.
              </Typography>
            </Panel>
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}
