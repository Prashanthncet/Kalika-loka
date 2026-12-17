"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import LightbulbOutlined from "@mui/icons-material/LightbulbOutlined";
import SendRounded from "@mui/icons-material/SendRounded";
import ListenButton from "@/components/ListenButton";
import Recorder from "@/components/Recorder";
import { ErrorRetry, Eyebrow, LoadingBlock, Panel, Tag, Thinking } from "@/components/ui";
import { api, ApiError, label } from "@/lib/client";
import { useStream } from "@/lib/stream";
import VoiceDock, { useVoiceMode } from "@/components/voice/VoiceDock";
import { useHandsFree } from "@/components/voice/useHandsFree";
import ReportCard from "./ReportCard";
import { categoryLabel, personaRole, type Report, type SessionScenario, type Turn, type TurnResult } from "./types";

function Bubble({ who, children, action }: { who: "me" | "them"; children: React.ReactNode; action?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const me = who === "me";
  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      sx={{
        alignSelf: me ? "flex-end" : "flex-start",
        maxWidth: { xs: "88%", sm: "78%" },
        px: 2,
        py: 1.25,
        borderRadius: me ? "20px 20px 6px 20px" : "20px 20px 20px 6px",
        bgcolor: me ? "primaryContainer.main" : "background.paper",
        color: me ? "primaryContainer.contrastText" : "text.primary",
        border: me ? 0 : 1,
        borderColor: "divider",
        overflowWrap: "anywhere",
        display: "flex",
        alignItems: "center",
        gap: 0.5,
      }}
    >
      <Typography component="div" sx={{ fontSize: 16, lineHeight: 1.5, flex: 1 }}>
        {children}
      </Typography>
      {action}
    </Box>
  );
}

/** The one correction shown for a turn; the rest are saved to the mistake book. */
function Note({ f }: { f: TurnResult }) {
  const issue = f.issues[0];
  const better = f.natural_alternative && f.natural_alternative.trim() !== f.original.trim() ? f.natural_alternative : "";
  if (!issue && !better) return null;
  return (
    <Box sx={{ alignSelf: "flex-end", maxWidth: { xs: "88%", sm: "78%" }, borderLeft: 3, borderColor: "primary.main", pl: 1.5, py: 0.25 }}>
      {issue && (
        <Typography variant="body2">
          <Box component="span" sx={{ textDecoration: "line-through", color: "text.secondary" }}>
            {issue.span}
          </Box>{" "}
          → <b>{issue.replacement}</b>
          <Box component="span" sx={{ color: "text.secondary" }}> · {issue.explanation_simple}</Box>
        </Typography>
      )}
      {better && (
        <Typography variant="body2" sx={{ mt: 0.25 }}>
          <Box component="span" sx={{ color: "text.secondary" }}>More natural: </Box>
          <span className="serif" style={{ fontSize: 16 }}>
            {better}
          </span>
        </Typography>
      )}
      {f.kannada_hint && (
        <Typography variant="body2" className="kn" color="text.secondary" sx={{ mt: 0.25 }}>
          {f.kannada_hint}
        </Typography>
      )}
      {(f.recorded ?? 0) > 1 && (
        <Typography variant="caption" color="text.disabled">
          {f.recorded! - 1} more saved to your mistake book.
        </Typography>
      )}
    </Box>
  );
}

export default function SpeakSession({ scenarioId, audioConsent, onExit }: { scenarioId: string; audioConsent: boolean; onExit: () => void }) {
  const [round, setRound] = useState(0); // bump to restart the same scene
  const [sid, setSid] = useState<string | null>(null);
  const [sc, setSc] = useState<SessionScenario | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [ending, setEnding] = useState(false);
  const [showPhrases, setShowPhrases] = useState(false);
  const [consent, setConsent] = useState(audioConsent);
  const [failedMsg, setFailedMsg] = useState<string | null>(null);
  const [mode, setMode] = useVoiceMode();
  const stream = useStream<TurnResult>();
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(-1);

  useEffect(() => {
    if (started.current === round) return;
    started.current = round;
    api<{ sessionId: string; scenario: SessionScenario; opening: string }>("/speaking/sessions", { method: "POST", json: { scenarioId } })
      .then((s) => {
        setSid(s.sessionId);
        setSc(s.scenario);
        setTurns([{ role: "assistant", text: s.opening }]);
      })
      .catch((e) => setError(e));
  }, [scenarioId, round]);

  const partialReply = stream.streaming ? stream.partial?.reply : undefined;
  const replying = !!partialReply;
  useEffect(() => {
    if (turns.length > 1 || replying || report || ending) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, replying, report, ending]);

  /** One learner turn; resolves with the partner's reply, or null when it failed (the error shows with Retry). */
  async function turn(msg: string): Promise<string | null> {
    if (!sid) return null;
    setError(null);
    setFailedMsg(null);
    setTurns((t) => [...t, { role: "user", text: msg }]);
    const r = await stream.start(`/speaking/sessions/${sid}/turn`, { text: msg });
    if (r) {
      setTurns((t) => [...t, { role: "assistant", text: r.reply, feedback: r }]);
      return r.reply;
    }
    setTurns((t) => t.slice(0, -1));
    setFailedMsg(msg);
    return null;
  }

  // Hands-free: speak, pause, and the reply is sent and read aloud; then it listens again.
  const loop = useHandsFree({ respond: (t) => turn(t) });

  async function send() {
    if (!sid || !text.trim() || stream.streaming) return;
    const msg = text.trim();
    setText("");
    if ((await turn(msg)) === null) setText(msg);
  }

  function retry() {
    if (mode === "voice" && failedMsg) void loop.submit(failedMsg);
    else void send();
  }

  async function finish() {
    if (!sid) return;
    loop.stop();
    setEnding(true);
    setError(null);
    try {
      setReport((await api<{ summary: Report }>(`/speaking/sessions/${sid}/end`, { method: "POST" })).summary);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setEnding(false);
    }
  }

  function again() {
    loop.stop();
    setReport(null);
    setSid(null);
    setTurns([]);
    setText("");
    setRound((r) => r + 1);
  }

  const learnerTurns = turns.filter((t) => t.role === "user").length;
  const who = sc ? personaRole(sc.persona) : null;
  const streamError = stream.error;

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 860, mx: "auto", width: "100%" }}>
      <Box>
        <Button startIcon={<ArrowBackRounded />} onClick={onExit} sx={{ ml: -1 }}>
          All scenes
        </Button>
      </Box>

      {!sc && !error && <LoadingBlock rows={2} />}
      {sc && who && (
        <Panel tone="espresso" pad={3}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Avatar sx={{ width: 54, height: 54, bgcolor: "primary.main", color: "#fff", fontWeight: 800, fontSize: 22, flexShrink: 0 }} aria-hidden>
              {who.initial}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="overline" sx={{ opacity: 0.7, display: "block", lineHeight: 1.6 }}>
                {categoryLabel(sc.category)} · {label(sc.level)}
              </Typography>
              <Typography component="h1" sx={{ fontWeight: 800, fontSize: { xs: 21, sm: 26 }, letterSpacing: "-0.03em", lineHeight: 1.15 }}>
                {sc.title}
              </Typography>
              <Typography sx={{ opacity: 0.8, fontSize: 14.5, mt: 0.25 }}>
                You are talking to {who.intro}
              </Typography>
            </Box>
          </Stack>
        </Panel>
      )}

      {sc?.goal && (
        <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start", p: 2, borderRadius: "18px", border: 1, borderColor: "divider", bgcolor: "surfaceContainer" }}>
          <FlagOutlined sx={{ color: "primary.main", mt: "3px" }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Eyebrow sx={{ lineHeight: 1.4 }}>Your goal</Eyebrow>
            <Typography className="serif" sx={{ fontSize: { xs: 18, sm: 20 }, lineHeight: 1.3 }}>
              {sc.goal}
            </Typography>
            {sc.phrases.length > 0 && !report && (
              <>
                <Button size="small" startIcon={<LightbulbOutlined />} onClick={() => setShowPhrases((v) => !v)} sx={{ mt: 1, ml: -1 }} aria-expanded={showPhrases}>
                  {showPhrases ? "Hide useful phrases" : "Show useful phrases"}
                </Button>
                <Collapse in={showPhrases}>
                  <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: "wrap", mt: 1 }}>
                    {sc.phrases.map((p) => (
                      <Tag key={p}>{p}</Tag>
                    ))}
                  </Stack>
                </Collapse>
              </>
            )}
          </Box>
        </Box>
      )}

      <Stack spacing={1.25} aria-live="polite">
        {turns.map((t, i) =>
          t.role === "user" ? (
            <Stack key={i} spacing={0.75}>
              <Bubble who="me">{t.text}</Bubble>
              {turns[i + 1]?.feedback && <Note f={turns[i + 1].feedback!} />}
            </Stack>
          ) : (
            <Bubble key={i} who="them" action={<ListenButton text={t.text} compact label="Listen" />}>
              {t.text}
            </Bubble>
          ),
        )}
        {stream.streaming &&
          (partialReply ? (
            <Bubble who="them">
              {partialReply}
              <Box component="span" sx={{ display: "inline-block", width: 7, height: 15, ml: 0.5, bgcolor: "primary.main", verticalAlign: "middle", animation: "blink 1s steps(2) infinite", "@keyframes blink": { "50%": { opacity: 0 } } }} />
            </Bubble>
          ) : (
            <Thinking label={`${who?.name === "your partner" ? "Your partner" : (who?.name ?? "Your partner")} is thinking`} note="The tutor runs on this computer, so a reply can take 20 to 40 seconds." />
          ))}
        {ending && <Thinking label="Writing your report" note="This takes about half a minute." />}
        {(error || streamError) && <ErrorRetry error={(error ?? streamError)!} onRetry={error && !sid ? again : streamError && (failedMsg || text) ? retry : undefined} />}
        <Box ref={end} sx={{ scrollMarginBottom: { xs: "calc(330px + env(safe-area-inset-bottom))", md: "290px" } }} />
      </Stack>

      {report ? (
        <ReportCard report={report} turns={learnerTurns} onAgain={again} onExit={onExit} />
      ) : (
        sid && (
          <VoiceDock
            loop={loop}
            mode={mode}
            setMode={setMode}
            consented={consent}
            onConsented={() => setConsent(true)}
            who={who && who.name !== "your partner" ? who.name : "Your partner"}
            disabled={stream.streaming || ending}
            typed={
              <Stack spacing={1.5}>
                <Recorder audioConsent={consent} onConsent={() => setConsent(true)} onTranscript={(t) => setText(t)} />
                <TextField
                  label="Your reply"
                  helperText="Speak or type. You can edit the transcript before sending."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  multiline
                  maxRows={5}
                  slotProps={{ htmlInput: { maxLength: 800 } }}
                />
                <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                  <Button variant="contained" size="large" endIcon={<SendRounded />} onClick={send} disabled={stream.streaming || ending || !text.trim()}>
                    Send
                  </Button>
                </Stack>
              </Stack>
            }
            footer={
              <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }} useFlexGap>
                <Tag>{learnerTurns === 0 ? "Answer to begin" : `${learnerTurns} repl${learnerTurns === 1 ? "y" : "ies"}`}</Tag>
                <Button variant="outlined" size="small" onClick={finish} disabled={stream.streaming || ending || learnerTurns === 0}>
                  Finish and see report
                </Button>
              </Stack>
            }
          />
        )
      )}
    </Stack>
  );
}
