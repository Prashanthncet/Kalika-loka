"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SendRounded from "@mui/icons-material/SendRounded";
import { LearnerBubble, TutorBubble } from "@/components/talk/Bubbles";
import SessionReport from "@/components/talk/SessionReport";
import TalkSetup, { type RecentTalk, type TopicKey } from "@/components/talk/TalkSetup";
import type { Focus, TalkReply, TalkReport, UiTurn } from "@/components/talk/types";
import { ErrorRetry, LoadingBlock, PageHeader, Tag, Thinking } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import VoiceDock, { useVoiceMode } from "@/components/voice/VoiceDock";
import { useHandsFree } from "@/components/voice/useHandsFree";
import { useStream } from "@/lib/stream";

type Me = { level: string; audioConsent: boolean; supportLanguage: string };
type Session = { id: string; topicLabel: string };
type EndData = { went_well: string; better_original: string; better_sentence: string; practise_next: string; report: TalkReport };

const VOICE_KEY = "kl_talk_voice";

export default function TalkPage() {
  const me = useApi<Me>("/me");
  const focus = useApi<{ focus: Focus }>("/mistakes/focus");
  const recent = useApi<{ sessions: RecentTalk[] }>("/talk/sessions");
  const [topic, setTopic] = useState<TopicKey>("free");
  const [length, setLength] = useState<"short" | "normal">("normal");
  const [session, setSession] = useState<Session | null>(null);
  const [turns, setTurns] = useState<UiTurn[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<ApiError | null>(null);
  const [text, setText] = useState("");
  const [mode, setMode] = useVoiceMode();
  const [consent, setConsent] = useState<boolean | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [failed, setFailed] = useState<{ text: string; spoken: boolean; durationMs: number | null } | null>(null);
  const [report, setReport] = useState<TalkReport | null>(null);
  const turn = useStream<TalkReply>();
  const end = useStream<EndData>();
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read a saved preference once on mount
    setVoiceOn(localStorage.getItem(VOICE_KEY) !== "off");
    if (new URLSearchParams(window.location.search).get("topic") === "focus") setTopic("focus");
  }, []);
  const consented = consent ?? me.data?.audioConsent ?? false;

  /** One learner turn; resolves with the reply, or null when it failed (shown with Try again). */
  const send = useCallback(
    async (msg: string, spoken: boolean, durationMs: number | null): Promise<string | null> => {
      if (!session || !msg.trim()) return null;
      setFailed(null);
      setTurns((t) => [...t, { role: "user", text: msg, spoken }]);
      const r = await turn.start(`/talk/sessions/${session.id}/turn`, { text: msg, spoken, durationMs: durationMs ? Math.round(durationMs) : null });
      if (!r) {
        setTurns((t) => t.slice(0, -1));
        setFailed({ text: msg, spoken, durationMs });
        return null;
      }
      setTurns((t) => {
        const copy = t.slice();
        const last = copy[copy.length - 1];
        if (last?.role === "user") copy[copy.length - 1] = { ...last, metrics: r.metrics, correction: r.correction, natural: r.natural, slips: r.slips };
        return [...copy, { role: "assistant", text: r.reply, kannadaHint: r.kannada_hint }];
      });
      return r.reply;
    },
    [session, turn],
  );

  // Hands-free: speak, pause, and it is sent; the reply is read aloud (if on), then it listens again.
  const loop = useHandsFree({ respond: (t, d) => send(t, true, d), speakReplies: voiceOn });
  const say = (t: string) => {
    if (voiceOn && t) loop.say(t);
  };
  async function sendTyped(m: string) {
    const r = await send(m, false, null);
    if (r) say(r);
  }

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, turn.streaming, report, end.streaming]);

  async function start() {
    setStarting(true);
    setStartError(null);
    try {
      const s = await api<{ sessionId: string; topicLabel: string; opening: string }>("/talk/sessions", { method: "POST", json: { topic, length } });
      setSession({ id: s.sessionId, topicLabel: s.topicLabel });
      setTurns([{ role: "assistant", text: s.opening }]);
      setReport(null);
      end.reset();
      say(s.opening);
    } catch (e) {
      setStartError(e as ApiError);
    } finally {
      setStarting(false);
    }
  }

  async function finish() {
    if (!session) return;
    loop.stop();
    const d = await end.start(`/talk/sessions/${session.id}/end`);
    if (d?.report) {
      setReport(d.report);
      void recent.reload();
    }
  }

  function again() {
    loop.stop();
    setSession(null);
    setTurns([]);
    setReport(null);
    end.reset();
    turn.reset();
  }

  if (me.loading) return <LoadingBlock rows={4} />;
  if (me.error) return <ErrorRetry error={me.error} onRetry={me.reload} />;

  const learnerTurns = turns.filter((t) => t.role === "user").length;
  const busy = turn.streaming;
  const reviewing = end.streaming || !!report || !!end.data;

  if (!session)
    return (
      <>
        <PageHeader eyebrow="Talk" title="Just talk," accent="out loud" subtitle="A calm, voice-first conversation. Speak, listen, and get one clear correction at a time — with a short review at the end." />
        {startError && (
          <Box sx={{ mb: 2 }}>
            <ErrorRetry error={startError} onRetry={start} />
          </Box>
        )}
        <TalkSetup topic={topic} setTopic={setTopic} length={length} setLength={setLength} level={me.data?.level ?? "beginner"} focus={focus.data?.focus ?? null} recent={recent.data?.sessions ?? []} starting={starting} onStart={start} />
      </>
    );

  return (
    <Box sx={{ maxWidth: 780, mx: "auto" }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between", mb: 2.5, mt: { xs: 0.5, md: 1 } }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main" sx={{ display: "block", lineHeight: 1.4 }}>
            Talk
          </Typography>
          <Typography variant="h4" component="h1" noWrap sx={{ fontSize: { xs: 22, md: 28 } }}>
            {session.topicLabel}
          </Typography>
        </Box>
        {!reviewing && (
          <Button variant="tonal" onClick={finish} disabled={busy || learnerTurns < 1} sx={{ flexShrink: 0 }}>
            End session
          </Button>
        )}
      </Stack>

      <Stack spacing={2.25} aria-live="polite" sx={{ mb: 3 }}>
        {turns.map((t, i) => (t.role === "assistant" ? <TutorBubble key={i} text={t.text} kannadaHint={t.kannadaHint} /> : <LearnerBubble key={i} {...t} />))}
        {busy && (turn.partial?.reply ? <TutorBubble text={turn.partial.reply} streaming /> : <Thinking label="Thinking" note="Running on this computer, so it takes a little while." />)}
        {failed && turn.error && (
          <Alert
            severity="warning"
            action={
              <Button color="inherit" size="small" onClick={() => (mode === "voice" && failed.spoken ? void loop.submit(failed.text, failed.durationMs) : void sendTyped(failed.text))}>
                Try again
              </Button>
            }
          >
            {turn.error.message} Your words: “{failed.text}”
          </Alert>
        )}
      </Stack>

      {reviewing && (
        <Box sx={{ mb: 3 }}>
          {end.streaming && !end.partial?.went_well && <Thinking label="Writing your review" note="Running on this computer, so it takes a little while." />}
          {(end.partial?.went_well || report) && <SessionReport report={report} partial={end.partial} onAgain={again} />}
        </Box>
      )}
      {end.error && !end.streaming && (
        <Box sx={{ mb: 3 }}>
          <ErrorRetry error={end.error} onRetry={finish} />
        </Box>
      )}
      <Box ref={bottom} sx={{ scrollMarginBottom: { xs: "calc(330px + env(safe-area-inset-bottom))", md: "290px" } }} />

      {!reviewing && (
        <VoiceDock
          loop={loop}
          mode={mode}
          setMode={setMode}
          consented={consented}
          onConsented={() => setConsent(true)}
          who="Kalika"
          disabled={busy}
          stickyTyped
          typed={
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault();
                const m = text.trim();
                if (!m || busy) return;
                setText("");
                void sendTyped(m);
              }}
              sx={{ display: "flex", gap: 1, alignItems: "flex-end" }}
            >
              <TextField
                fullWidth
                size="small"
                multiline
                maxRows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    (e.currentTarget.closest("form") as HTMLFormElement | null)?.requestSubmit();
                  }
                }}
                placeholder="Type your answer"
                slotProps={{ htmlInput: { maxLength: 800, "aria-label": "Your answer" } }}
              />
              <IconButton type="submit" aria-label="Send" disabled={busy || !text.trim()} sx={{ width: 48, height: 48, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" } }}>
                <SendRounded />
              </IconButton>
            </Box>
          }
          footer={
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={voiceOn}
                    onChange={(e) => {
                      setVoiceOn(e.target.checked);
                      localStorage.setItem(VOICE_KEY, e.target.checked ? "on" : "off");
                      if (!e.target.checked && loop.phase === "speaking") {
                        if (loop.on) loop.tap(); // stop reading aloud, keep listening
                        else loop.stop();
                      }
                    }}
                  />
                }
                label={<Typography variant="caption">Read replies aloud</Typography>}
              />
              <Tag>{learnerTurns === 0 ? "Say anything to begin" : `${learnerTurns} turn${learnerTurns === 1 ? "" : "s"}`}</Tag>
            </Stack>
          }
        />
      )}
    </Box>
  );
}
