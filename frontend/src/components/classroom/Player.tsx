"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import DownloadRounded from "@mui/icons-material/DownloadRounded";
import PanToolOutlined from "@mui/icons-material/PanToolOutlined";
import PauseRounded from "@mui/icons-material/PauseRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import SkipPreviousRounded from "@mui/icons-material/SkipPreviousRounded";
import VolumeOffRounded from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import { motion } from "motion/react";
import { Confetti } from "@/components/motion";
import { ErrorRetry, Eyebrow, LoadingBlock, Tag, Thinking } from "@/components/ui";
import { api, useApi } from "@/lib/client";
import { useStream } from "@/lib/stream";
import { buildLessonHtml, CAST, exportFileName, quizVerdict, sceneScript, type Lesson, type Line, type QuizScene, type Scene, type SceneType } from "./lesson";
import { Caption, DiscussionBoard, Person, QuizBoard, SlideCard, STAGE_ACCENT, STAGE_MUTED, STAGE_TEXT, WhiteboardView } from "./Stage";
import { canSpeak, onVoicesReady, speakLine } from "./voice";
import MicAsk from "./MicAsk";
import NativeLine from "./NativeLine";
import { NATIVE_NAME, replyLines, scriptOf, toNative, type Native } from "./native";
import { warmNative } from "./nativeVoice";
import ExplainBar from "./ExplainBar";
import VoiceDialog from "./VoiceDialog";
import RaiseHand from "./RaiseHand";

type Me = { name: string; guest: boolean; supportLanguage: "kn" | "te" | "hi" | "en"; audioConsent: boolean };
const TYPE_LABEL: Record<SceneType, string> = { slide: "Slide", whiteboard: "Whiteboard", quiz: "Quiz", discussion: "Discussion" };
const SPEEDS = [0.85, 1, 1.2];

export default function Player({ id }: { id: string }) {
  const res = useApi<{ lesson: Lesson }>(`/classroom/lessons/${id}`);
  const me = useApi<Me>("/me");
  if (res.error) return <ErrorRetry error={res.error} onRetry={res.reload} />;
  if (!res.data) return <LoadingBlock rows={3} />;
  return <Classroom key={id} lesson={res.data.lesson} me={me.data} />;
}

function Classroom({ lesson, me }: { lesson: Lesson; me: Me | null }) {
  const n = lesson.outline.length;
  const kn = me?.supportLanguage === "kn"; // lessons carry a stored Kannada line; Telugu/Hindi students use "See in …" instead
  const native = toNative(me?.supportLanguage);
  const studentName = me && !me.guest ? me.name.split(" ")[0] : undefined;

  const [scenes, setScenes] = useState<(Scene | null)[]>(lesson.scenes);
  const [idx, setIdx] = useState(() => Math.min(lesson.progress ?? 0, n - 1));
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const [queue, setQueue] = useState<Line[]>([]); // interjections: answers, feedback, quiz verdicts
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [noVoices, setNoVoices] = useState(false);
  const [quizPicks, setQuizPicks] = useState<Record<number, (number | null)[]>>({});
  const [handOpen, setHandOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const [answered, setAnswered] = useState<Record<number, string>>({});
  const [finished, setFinished] = useState(lesson.status === "finished");
  const [confetti, setConfetti] = useState(0);
  const [voiceOpen, setVoiceOpen] = useState(false); // teacher's voice settings
  const [voiceBusy, setVoiceBusy] = useState(false); // the natural voice is being prepared
  const [explaining, setExplaining] = useState<Native | null>(null);

  /* ---------- lazy scene generation: current scene first, then one ahead ---------- */
  const gen = useStream<Scene>();
  const [genIdx, setGenIdx] = useState<number | null>(null);
  const inflight = useRef<number | null>(null);
  const all = useMemo(() => scenes.map((s, i) => s ?? (genIdx === i && gen.data ? gen.data : null)), [scenes, genIdx, gen.data]);
  const startGen = gen.start;
  useEffect(() => {
    if (inflight.current !== null || gen.error) return;
    const target = !all[idx] ? idx : idx + 1 < n && !all[idx + 1] ? idx + 1 : null;
    if (target === null) return;
    inflight.current = target;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGenIdx(target);
    void startGen(`/classroom/lessons/${lesson.id}/scenes/${target}`).then((d) => {
      inflight.current = null;
      if (d) setScenes((s) => s.map((x, i) => (i === target ? d : x)));
    });
  }, [all, idx, n, gen.error, startGen, lesson.id]);

  const scene = all[idx];
  const partial = !scene && genIdx === idx ? (gen.partial as Partial<Scene> | null) : null;
  const outline = lesson.outline[idx];

  /* ---------- narration ---------- */
  const script = useMemo(() => (scene ? sceneScript(scene, { kn, studentName }) : []), [scene, kn, studentName]);
  const current: Line | undefined = queue[0] ?? script[Math.min(lineIdx, script.length - 1)];
  const scriptDone = lineIdx >= script.length;

  useEffect(() => onVoicesReady(() => setNoVoices(!canSpeak() || window.speechSynthesis.getVoices().length === 0)), []);

  useEffect(() => {
    if (!playing || !scene) return;
    const line = queue[0] ?? script[lineIdx];
    if (!line) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlaying(false);
      return;
    }
    const ac = new AbortController();
    void speakLine(line, { rate, muted, signal: ac.signal, onLoading: setVoiceBusy }).then(() => {
      if (ac.signal.aborted) return;
      if (queue[0]) setQueue((q) => q.slice(1));
      else setLineIdx((i) => i + 1);
    });
    return () => ac.abort();
  }, [playing, scene, script, lineIdx, queue, rate, muted]);

  useEffect(() => () => {
    if (canSpeak()) window.speechSynthesis.cancel();
  }, []);

  const say = useCallback((lines: Line[]) => {
    warmNative(lines);
    setQueue((q) => [...q, ...lines]);
    setPlaying(true);
  }, []);

  /* cue: what the board shows. Before starting (or after the script) everything is visible. */
  const cue = !started || scriptDone ? 99 : Math.max(0, ...script.slice(0, lineIdx + 1).map((l) => l.cue ?? 0));
  const callOn = scene?.type === "discussion" && (scriptDone || !!script[lineIdx]?.callOn || !started);

  function goTo(i: number) {
    if (i < 0 || i >= n) return;
    setIdx(i);
    setLineIdx(0);
    setQueue([]);
    setPlaying(started);
    setHandOpen(false);
    setAnswer("");
    void api(`/classroom/lessons/${lesson.id}`, { method: "PATCH", json: { scene: i } }).catch(() => {});
  }

  function start() {
    setStarted(true);
    setLineIdx(0);
    setPlaying(true);
  }

  function togglePlay() {
    if (!started) return start();
    if (playing) return setPlaying(false);
    if (scriptDone && !queue.length) setLineIdx(0);
    setPlaying(true);
  }

  /* ---------- quiz ---------- */
  function onQuizChecked(picks: (number | null)[]) {
    if (scene?.type !== "quiz") return;
    setQuizPicks((p) => ({ ...p, [idx]: picks }));
    const q = scene as QuizScene;
    const correct = q.questions.filter((x, i) => picks[i] === x.answer).length;
    const firstWrong = q.questions.find((x, i) => picks[i] !== x.answer);
    void api(`/classroom/lessons/${lesson.id}`, { method: "PATCH", json: { quiz: { scene: idx, picks } } }).catch(() => {});
    setStarted(true);
    say([
      { speaker: "teacher", text: `You got ${correct} out of ${q.questions.length}. ${quizVerdict(correct, q.questions.length)}` },
      ...(firstWrong?.why ? [{ speaker: "teacher" as const, text: `About "${firstWrong.q}": ${firstWrong.why}` }] : []),
    ]);
  }

  /* ---------- raise hand + discussion answer (streamed teacher reply) ---------- */
  const ask = useStream<{ text: string }>();
  const [askMode, setAskMode] = useState<"ask" | "discuss" | null>(null);
  /** Returns true when the teacher answered. Kannada/Telugu text always asks for an answer in that language. */
  async function sendAsk(mode: "ask" | "discuss", text: string, explainIn = false, language?: "kn" | "te"): Promise<boolean> {
    if (!text.trim()) return false;
    setPlaying(false);
    setAskMode(mode);
    if (mode === "discuss") setAnswered((a) => ({ ...a, [idx]: text.trim() }));
    const wantsNative = explainIn || ["kn", "te"].includes(scriptOf(text));
    const d = await ask.start(`/classroom/lessons/${lesson.id}/ask`, { scene: idx, mode, text: text.trim(), ...(wantsNative ? { explainIn: true } : {}), ...(wantsNative && language ? { language } : {}) });
    if (d?.text) {
      if (mode === "ask") setHandOpen(false);
      setStarted(true);
      say(replyLines(d.text));
      return true;
    }
    return false;
  }
  /** "Explain in Kannada/Telugu": the teacher re-explains the current scene in that language, mixing in English words. */
  async function explainScene(l: "kn" | "te") {
    if (ask.streaming || !scene) return;
    setExplaining(l);
    setStarted(true);
    setHandOpen(false);
    await sendAsk("ask", `Please explain this part of the lesson again in ${NATIVE_NAME[l].english}, mixing in the simple English words students use.`, true, l);
    setExplaining(null);
  }
  function raiseHand() {
    setPlaying(false);
    setHandOpen((o) => !o);
  }

  /* ---------- finish + export ---------- */
  async function finish() {
    setPlaying(false);
    try {
      await api(`/classroom/lessons/${lesson.id}`, { method: "PATCH", json: { finished: true } });
    } catch {
      /* progress is best-effort */
    }
    setFinished(true);
    setConfetti((c) => c + 1);
    say([{ speaker: "teacher", text: `That's the end of our class${studentName ? `, ${studentName}` : ""}. Well done today! You can download this lesson to revise offline.` }]);
  }
  const readyCount = all.filter(Boolean).length;
  function download() {
    const html = buildLessonHtml({ ...lesson, scenes: all }, { kn });
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName(lesson.title);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- render ---------- */
  const speaking = playing && current ? current.speaker : null;
  const thinking = ask.streaming || voiceBusy;
  const captionWho = ask.streaming ? "teacher" : current?.speaker;
  const captionText = ask.streaming
    ? ask.text || "Ms. Kavya is thinking about your question…"
    : !scene
      ? "Ms. Kavya is preparing this part of the lesson…"
      : !started
        ? scene.type === "quiz"
          ? "Answer the questions, then press “Check my answers”."
          : "Press Play to start the class."
        : (current?.text ?? "");

  return (
    <Box sx={{ pb: { xs: 2, md: 0 } }}>
      <Confetti fire={confetti} />
      <VoiceDialog open={voiceOpen} onClose={() => setVoiceOpen(false)} lang={native} />
      {/* header */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" }, mb: { xs: 2, md: 3 } }}>
        <Box sx={{ minWidth: 0 }}>
          <Button component={Link} href="/classroom" startIcon={<ArrowBackRounded />} size="small" sx={{ ml: -1, mb: 0.5, color: "text.secondary" }}>
            All classes
          </Button>
          <Eyebrow>AI Classroom · {lesson.level}</Eyebrow>
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 26, md: 36 }, overflowWrap: "anywhere" }}>
            {lesson.title}
          </Typography>
          {lesson.sourceTitle && <Typography color="text.secondary" sx={{ fontSize: 14 }}>Built from “{lesson.sourceTitle}”</Typography>}
        </Box>
        <Tooltip title={readyCount < n ? `${readyCount} of ${n} scenes are ready. Scenes not opened yet are left out.` : "One HTML file: slides, board, quiz and narration work offline."}>
          <Button variant="text" size="small" startIcon={<DownloadRounded />} onClick={download} disabled={!readyCount} sx={{ alignSelf: { xs: "flex-start", sm: "auto" }, color: "text.secondary" }}>
            Download for offline
          </Button>
        </Tooltip>
      </Stack>

      {/* stage */}
      <Box
        sx={{
          position: "relative",
          borderRadius: { xs: "24px", md: "32px" },
          bgcolor: "espresso",
          backgroundImage: "radial-gradient(90% 70% at 50% -12%, rgba(226,147,88,.34) 0%, rgba(226,147,88,.08) 45%, transparent 70%), radial-gradient(60% 40% at 50% 110%, rgba(0,0,0,.35), transparent)",
          color: STAGE_TEXT,
          p: { xs: 1.75, sm: 2.5, md: 3.5 },
          overflow: "hidden",
          boxShadow: "0 40px 80px -40px rgba(36,22,15,.75)",
        }}
      >
        {/* scene header */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between", mb: { xs: 1.75, md: 2.5 }, flexWrap: "wrap", rowGap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: STAGE_ACCENT }}>
              Scene {idx + 1} of {n} · {TYPE_LABEL[outline.type]}
            </Typography>
            <Typography sx={{ fontWeight: 750, fontSize: { xs: 17, md: 19 }, color: STAGE_TEXT }}>{outline.title}</Typography>
          </Box>
          <Stack direction="row" spacing={0.75} role="tablist" aria-label="Scenes">
            {lesson.outline.map((o, i) => (
              <Tooltip key={i} title={`${i + 1}. ${o.title}${all[i] ? "" : genIdx === i && gen.streaming ? " (preparing)" : " (not prepared yet)"}`}>
                <Box
                  component="button"
                  role="tab"
                  aria-selected={i === idx}
                  aria-label={`Scene ${i + 1}: ${o.title}`}
                  onClick={() => goTo(i)}
                  sx={{ all: "unset", cursor: "pointer", width: i === idx ? 28 : 10, height: 10, borderRadius: 10, bgcolor: i === idx ? STAGE_ACCENT : all[i] ? "rgba(244,238,228,.55)" : "rgba(244,238,228,.18)", transition: "width 250ms", position: "relative", "&::after": { content: '""', position: "absolute", inset: -14 }, "&:focus-visible": { outline: `2px solid ${STAGE_ACCENT}`, outlineOffset: 3 } }}
                />
              </Tooltip>
            ))}
          </Stack>
        </Stack>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0,1fr)", md: "minmax(0,1fr) 124px" }, gap: { xs: 2, md: 3 }, alignItems: "start" }}>
          {/* board */}
          <Box sx={{ minWidth: 0, position: "relative" }}>
            {scene ? (
              <SceneView
                key={idx}
                scene={scene}
                title={outline.title}
                cue={cue}
                started={started}
                quizResult={quizPicks[idx]}
                onQuizChecked={onQuizChecked}
              >
                {scene.type === "discussion" && callOn && (
                  <DiscussionAnswer
                    me={me}
                    value={answer}
                    onChange={setAnswer}
                    sent={answered[idx]}
                    busy={ask.streaming && askMode === "discuss"}
                    onSend={() => sendAsk("discuss", answer)}
                  />
                )}
              </SceneView>
            ) : (
              <Preparing partial={partial} type={outline.type} title={outline.title} error={genIdx === idx ? gen.error : null} onRetry={() => gen.reset()} streaming={gen.streaming && genIdx === idx} />
            )}
            {!started && scene && scene.type !== "quiz" && (
              <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(20,12,8,.45)", backdropFilter: "blur(1.5px)", borderRadius: "20px" }}>
                <Button variant="contained" size="large" startIcon={<PlayArrowRounded />} onClick={start} sx={{ px: 4, height: 54, fontSize: 17, boxShadow: "0 20px 40px -16px rgba(180,95,43,.8)" }}>
                  {idx === 0 && lesson.status === "ready" ? "Start the class" : "Continue the class"}
                </Button>
              </Box>
            )}
          </Box>

          {/* people */}
          <Box sx={{ display: "flex", flexDirection: { xs: "row", md: "column" }, justifyContent: { xs: "space-around", md: "flex-start" }, alignItems: "center", gap: { xs: 0.5, md: 2 }, py: { xs: 1, md: 0 }, borderTop: { xs: "1px solid rgba(255,255,255,.08)", md: "none" }, borderLeft: { md: "1px solid rgba(255,255,255,.08)" }, pl: { md: 2 } }}>
            <Person who="teacher" speaking={speaking === "teacher"} thinking={thinking} size={52} showRole={false} />
            <Person who="arjun" speaking={speaking === "arjun"} size={38} showRole={false} />
            <Person who="meera" speaking={speaking === "meera"} size={38} showRole={false} />
            <Person who="student" hand={handOpen} speaking={false} size={38} showRole={false} />
          </Box>
        </Box>

        {/* captions */}
        <Box sx={{ mt: { xs: 1.5, md: 2.5 }, pt: 1.75, borderTop: "1px solid rgba(255,255,255,.1)" }}>
          <Caption who={captionWho} text={captionText} lang={ask.streaming ? undefined : current?.lang} live={ask.streaming} />
          {started && !ask.streaming && current && (current.lang ?? "en") === "en" && scriptOf(current.text) === "en" && (
            <NativeLine text={current.text} lang={native} onListen={() => setPlaying(false)} />
          )}
          {voiceBusy && (
            <Typography role="status" sx={{ fontSize: 13, color: STAGE_ACCENT, mt: 0.75, px: { xs: 0.5, md: 1 } }}>
              Getting Ms. Kavya&apos;s voice ready…
            </Typography>
          )}
          {scene && <ExplainBar native={native} busy={ask.streaming} active={explaining} onExplain={(l) => void explainScene(l)} onVoice={() => setVoiceOpen(true)} />}
          {noVoices && <Typography sx={{ fontSize: 12, color: STAGE_MUTED, mt: 0.5 }}>This browser has no speech voices, so captions move on by themselves.</Typography>}
        </Box>
      </Box>

      {/* raise hand panel */}
      <Collapse in={handOpen} unmountOnExit>
        <RaiseHand audioConsent={!!me?.audioConsent} native={native} busy={ask.streaming && askMode === "ask"} onAsk={(t, explainIn) => sendAsk("ask", t, explainIn)} />
      </Collapse>
      {ask.error && <Box sx={{ mt: 2 }}><ErrorRetry error={ask.error} /></Box>}

      {/* controls: sticky above the phone bottom nav; phones also get a compact caption here */}
      <Box sx={{ position: "sticky", bottom: { xs: "calc(80px + env(safe-area-inset-bottom))", md: 16 }, zIndex: 5, mt: 2 }}>
      {started && captionText && (
        <Box aria-hidden sx={{ display: { xs: "block", md: "none" }, mb: 0.75, px: 1.75, py: 1, borderRadius: "16px", bgcolor: "espresso", color: STAGE_TEXT, boxShadow: "0 12px 30px -18px rgba(0,0,0,.7)" }}>
          <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: STAGE_ACCENT }}>{captionWho ? CAST[captionWho].name : ""}</Typography>
          <Typography className={scriptOf(captionText) === "en" ? "serif" : scriptOf(captionText)} sx={{ fontSize: 15.5, lineHeight: 1.3, color: STAGE_TEXT, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {captionText}
          </Typography>
        </Box>
      )}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: { xs: 0.5, sm: 1 },
          p: 0.75,
          borderRadius: "100px",
          bgcolor: "rgba(var(--mui-palette-background-paperChannel) / 0.92)",
          backdropFilter: "blur(14px)",
          border: 1,
          borderColor: "divider",
          boxShadow: "0 18px 40px -22px rgba(40,22,10,.5)",
        }}
      >
        <IconButton aria-label="Previous scene" onClick={() => goTo(idx - 1)} disabled={idx === 0} sx={{ width: 44, height: 44 }}>
          <SkipPreviousRounded />
        </IconButton>
        <IconButton aria-label={playing ? "Pause" : "Play"} onClick={togglePlay} disabled={!scene} sx={{ width: 48, height: 48, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "action.disabledBackground" } }}>
          {playing ? <PauseRounded /> : <PlayArrowRounded />}
        </IconButton>
        {idx < n - 1 ? (
          <IconButton aria-label="Next scene" onClick={() => goTo(idx + 1)} sx={{ width: 44, height: 44, ...(scriptDone && started && !playing ? { bgcolor: "primaryContainer.main", animation: "kl-nudge 1.6s ease-in-out infinite", "@keyframes kl-nudge": { "50%": { transform: "translateX(3px)" } } } : {}) }}>
            <SkipNextRounded />
          </IconButton>
        ) : (
          <Tooltip title={finished ? "Class finished" : "Finish the class"}>
            <span>
              <IconButton aria-label="Finish the class" onClick={finish} disabled={finished || !scene} sx={{ width: 44, height: 44, color: finished ? "sage.main" : "primary.main" }}>
                <CheckCircleRounded />
              </IconButton>
            </span>
          </Tooltip>
        )}
        <Box sx={{ flex: 1 }} />
        <Button size="small" onClick={() => setRate(SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length])} aria-label={`Speed ${rate}x`} sx={{ minWidth: 44, px: 1.25, height: 44, fontWeight: 750, color: "text.secondary" }}>
          {rate}×
        </Button>
        <IconButton aria-label={muted ? "Turn voice on" : "Mute voice"} onClick={() => setMuted((m) => !m)} sx={{ width: 44, height: 44 }}>
          {muted ? <VolumeOffRounded /> : <VolumeUpRounded />}
        </IconButton>
        <Button variant={handOpen ? "contained" : "outlined"} startIcon={<PanToolOutlined />} onClick={raiseHand} aria-label="Raise hand" sx={{ height: 44, minWidth: 44, px: { xs: 1.5, sm: 2.25 }, "& .MuiButton-startIcon": { mr: { xs: 0.5, sm: 1 } }, "@media (max-width:379.95px)": { px: 1, "& .MuiButton-startIcon": { m: 0 } } }}>
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Raise hand</Box>
          <Box component="span" sx={{ display: { xs: "inline", sm: "none" }, "@media (max-width:379.95px)": { display: "none" } }}>Ask</Box>
        </Button>
      </Box>
      </Box>

      {/* lesson plan */}
      <Box sx={{ mt: { xs: 3, md: 4 } }}>
        <Eyebrow color="text.secondary">Lesson plan</Eyebrow>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: `repeat(${Math.min(n, 6)}, 1fr)` }, gap: 1.25, mt: 1 }}>
          {lesson.outline.map((o, i) => {
            const state = all[i] ? "ready" : genIdx === i && gen.streaming ? "preparing" : "waiting";
            const q = lesson.quiz.find((x) => x.scene === i);
            return (
              <Box
                key={i}
                component="button"
                onClick={() => goTo(i)}
                sx={{ all: "unset", cursor: "pointer", boxSizing: "border-box", p: 1.75, borderRadius: "16px", border: 1, borderColor: i === idx ? "primary.main" : "divider", bgcolor: i === idx ? "primaryContainer.main" : "transparent", minHeight: 44, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" } }}
              >
                <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "text.secondary" }}>
                  {i + 1} · {TYPE_LABEL[o.type]}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 14.5, mt: 0.25 }}>{o.title}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }}>
                  <Tag tone={state === "ready" ? "sage" : "line"} sx={{ height: 22, fontSize: 11.5 }}>
                    {state === "ready" ? "Ready" : state === "preparing" ? "Preparing…" : "Prepared when you arrive"}
                  </Tag>
                  {q && <Tag tone="accent" sx={{ height: 22, fontSize: 11.5 }}>{q.correct}/{q.total}</Tag>}
                </Stack>
              </Box>
            );
          })}
        </Box>
        <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 1.5 }}>
          Each scene is written by the AI on this computer the first time you open it (about 20–40 seconds), then saved so replays are instant. AI teachers can make mistakes: check anything important with your lecturer.
        </Typography>
      </Box>
    </Box>
  );
}

function SceneView({ scene, title, cue, started, quizResult, onQuizChecked, children }: { scene: Scene; title: string; cue: number; started: boolean; quizResult?: (number | null)[]; onQuizChecked: (p: (number | null)[]) => void; children?: React.ReactNode }) {
  switch (scene.type) {
    case "slide":
      return <SlideCard scene={scene} title={title} showExample={!started || cue >= 2} />;
    case "whiteboard":
      return <WhiteboardView scene={scene} title={title} reveal={cue + 1} />;
    case "quiz":
      return <QuizBoard scene={scene} result={quizResult} onChecked={onQuizChecked} />;
    case "discussion":
      return (
        <DiscussionBoard scene={scene} title={title} reveal={cue}>
          {children}
        </DiscussionBoard>
      );
  }
}

/** While a scene is being written: honest note + whatever has streamed so far. */
function Preparing({ partial, type, title, error, onRetry, streaming }: { partial: Partial<Scene> | null; type: SceneType; title: string; error: Error | null; onRetry: () => void; streaming: boolean }) {
  const p = partial as Record<string, unknown> | null;
  return (
    <Stack spacing={2}>
      {error ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={onRetry}>Try again</Button>}>
          {error.message}
        </Alert>
      ) : (
        <Box sx={{ p: 2, borderRadius: "16px", bgcolor: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", "& .MuiTypography-root": { color: STAGE_TEXT }, "& .MuiTypography-caption": { color: STAGE_MUTED } }}>
          <Thinking label={streaming ? "Ms. Kavya is writing this scene" : "Waiting for the AI"} note="The AI runs on this computer, so a scene takes about 20–40 seconds. You can watch it being written below." />
        </Box>
      )}
      {p && type === "slide" && <SlideCard scene={p as Partial<Extract<Scene, { type: "slide" }>>} title={title} showExample />}
      {p && type === "whiteboard" && <WhiteboardView scene={p as Partial<Extract<Scene, { type: "whiteboard" }>>} title={title} reveal={99} writing />}
      {p && type === "discussion" && <DiscussionBoard scene={p as Partial<Extract<Scene, { type: "discussion" }>>} title={title} reveal={9} />}
      {p && type === "quiz" && (
        <Typography className="serif" sx={{ fontSize: 20, color: STAGE_MUTED }}>
          Writing question {Math.max(1, ((p.questions as unknown[]) ?? []).length)} of 3…
        </Typography>
      )}
      {!p && !error && (
        <Box component={motion.div} animate={{ opacity: [0.35, 0.6, 0.35] }} transition={{ duration: 2, repeat: Infinity }} sx={{ height: { xs: 200, md: 280 }, borderRadius: "20px", bgcolor: "rgba(255,255,255,.06)" }} />
      )}
    </Stack>
  );
}

function DiscussionAnswer({ me, value, onChange, sent, busy, onSend }: { me: Me | null; value: string; onChange: (v: string) => void; sent?: string; busy: boolean; onSend: () => void }) {
  if (sent && !busy) {
    return (
      <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start", flexDirection: "row-reverse" }}>
        <Person who="student" size={34} compact />
        <Box sx={{ bgcolor: "primary.main", color: "#fff", borderRadius: "16px", px: 1.75, py: 1.1, maxWidth: "85%" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 750, color: "inherit", opacity: 0.85 }}>You</Typography>
          <Typography sx={{ fontSize: 15, color: "inherit" }}>{sent}</Typography>
        </Box>
      </Box>
    );
  }
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} sx={{ bgcolor: "#fbf8f2", borderRadius: "18px", p: { xs: 1.75, md: 2.25 }, color: "#1b1511" }}>
      <Typography sx={{ fontWeight: 750, color: "#b45f2b", fontSize: 14, mb: 1 }}>Ms. Kavya calls on you: say or type your answer</Typography>
      <Box sx={{ "& .MuiTypography-root": { color: "#1b1511" } }}>
        <MicAsk audioConsent={!!me?.audioConsent} disabled={busy} label="Speak your answer" onText={(t) => onChange(value ? `${value} ${t}` : t)} />
      </Box>
      <TextField
        multiline
        minRows={2}
        fullWidth
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Two or three sentences…"
        slotProps={{ htmlInput: { maxLength: 600 } }}
        sx={{ mt: 1.25, "& .MuiInputBase-root": { bgcolor: "#fff", color: "#1b1511" } }}
      />
      <Button variant="contained" onClick={onSend} disabled={!value.trim() || busy} sx={{ mt: 1.25, width: { xs: "100%", sm: "auto" } }}>
        {busy ? "Ms. Kavya is reading…" : "Send my answer"}
      </Button>
    </Box>
  );
}
