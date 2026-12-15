"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import MicRounded from "@mui/icons-material/MicRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import GraphicEqRounded from "@mui/icons-material/GraphicEqRounded";
import PanToolRounded from "@mui/icons-material/PanToolRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { AnimatePresence, motion } from "motion/react";
import { speak, stopSpeaking, waitUntilSilent } from "@/components/ListenButton";
import { Spark, TutorMessage, UserMessage, Welcome } from "@/components/talk/GeminiChat";
import MicConsent from "@/components/talk/MicConsent";
import SessionReport from "@/components/talk/SessionReport";
import type { Focus, TalkReply, TalkReport, UiTurn } from "@/components/talk/types";
import { ErrorRetry, LoadingBlock, Thinking } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import { useVoiceTurn } from "@/lib/voice";
import { useStream } from "@/lib/stream";

type Me = { level: string; audioConsent: boolean; supportLanguage: string };
type Session = { id: string; topicLabel: string };
type EndData = { went_well: string; better_original: string; better_sentence: string; practise_next: string; report: TalkReport };
const TOPIC_KEYS = ["free", "my_day", "college", "career", "hobbies", "movies", "music", "gaming", "social", "tech", "food", "travel", "sports", "startup", "focus"] as const;
type TopicKey = (typeof TOPIC_KEYS)[number];

const VOICE_KEY = "kl_talk_voice";
const CHIPS = [
  { key: "free", emoji: "💬", label: "Free talk", hint: "Anything on your mind" },
  { key: "movies", emoji: "🎬", label: "Movies & series", hint: "Your favourite films and shows" },
  { key: "music", emoji: "🎧", label: "Music & reels", hint: "Songs stuck in your head" },
  { key: "gaming", emoji: "🎮", label: "Gaming", hint: "BGMI, Free Fire, esports" },
  { key: "social", emoji: "📱", label: "Social media", hint: "Instagram, YouTube, trends" },
  { key: "tech", emoji: "🤖", label: "Tech & AI", hint: "Phones, AI tools, gadgets" },
  { key: "sports", emoji: "🏏", label: "Cricket & sports", hint: "IPL, football, your heroes" },
  { key: "food", emoji: "🍜", label: "Food", hint: "Street food and favourites" },
  { key: "travel", emoji: "✈️", label: "Travel", hint: "Dream trips and weekend plans" },
  { key: "startup", emoji: "💡", label: "Money & startups", hint: "Business ideas and side hustles" },
  { key: "college", emoji: "🎓", label: "College life", hint: "Classes, friends, exams" },
  { key: "career", emoji: "💼", label: "Career", hint: "Jobs, interviews, plans" },
  { key: "my_day", emoji: "☀️", label: "My day", hint: "Routine and small moments" },
];

export default function TalkPage() {
  const me = useApi<Me>("/me");
  const focus = useApi<{ focus: Focus }>("/mistakes/focus");
  const [session, setSession] = useState<Session | null>(null);
  const [turns, setTurns] = useState<UiTurn[]>([]);
  const [text, setText] = useState("");
  const [consent, setConsent] = useState<boolean | null>(null);
  const [askConsent, setAskConsent] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [notice, setNotice] = useState<string | null>(null); // why Live stopped by itself
  const [live, setLive] = useState(false); // hands-free: listen, answer aloud, listen again
  const [speaking, setSpeaking] = useState(false);
  const wantLive = useRef(false);
  const [startError, setStartError] = useState<ApiError | null>(null);
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState<{ text: string; spoken: boolean; durationMs: number | null } | null>(null);
  const [report, setReport] = useState<TalkReport | null>(null);
  const turn = useStream<TalkReply>();
  const end = useStream<EndData>();
  const bottom = useRef<HTMLDivElement>(null);
  const liveRef = useRef(false);
  const creating = useRef<Promise<Session> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved preferences once on mount
    setVoiceOn(localStorage.getItem(VOICE_KEY) !== "off");
  }, []);
  const consented = consent ?? me.data?.audioConsent ?? false;

  const say = useCallback(
    (t: string) => {
      if (!voiceOn || !t) return;
      setSpeaking(true);
      void speak(t, "en");
      void waitUntilSilent().then(() => setSpeaking(false));
    },
    [voiceOn],
  );

  /** Cut Kalika off (voice, or a reply still being written) and hand the turn back to you. */
  const interrupt = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);

  /** A chat starts the moment you first speak or type (or tap a suggestion): no setup screen. */
  const ensureSession = useCallback(
    async (topic: TopicKey): Promise<Session> => {
      if (session) return session;
      creating.current ??= api<{ sessionId: string; topicLabel: string; opening: string }>("/talk/sessions", { method: "POST", json: { topic, length: "normal" } })
        .then((s) => {
          const ns = { id: s.sessionId, topicLabel: s.topicLabel };
          setSession(ns);
          return Object.assign(ns, { opening: s.opening });
        })
        .finally(() => {
          creating.current = null;
        });
      return creating.current;
    },
    [session],
  );

  const send = useCallback(
    async (msg: string, spoken: boolean, durationMs: number | null, using?: Session, detected?: string) => {
      const m = msg.trim();
      if (!m) return;
      let s = using ?? session;
      setFailed(null);
      setStartError(null);
      setTurns((t) => [...t, { role: "user", text: m, spoken, lang: detected }]);
      if (!s) {
        try {
          s = await ensureSession("free");
        } catch (e) {
          setTurns((t) => t.slice(0, -1));
          setStartError(e as ApiError);
          return;
        }
      }
      const r = await turn.start(`/talk/sessions/${s.id}/turn`, { text: m, spoken, durationMs: durationMs ? Math.round(durationMs) : null });
      if (!r) {
        setTurns((t) => t.slice(0, -1));
        setFailed({ text: m, spoken, durationMs });
        return;
      }
      setTurns((t) => {
        const copy = t.slice();
        const last = copy[copy.length - 1];
        if (last?.role === "user") copy[copy.length - 1] = { ...last, metrics: r.metrics, correction: r.correction, natural: r.natural, slips: r.slips };
        return [...copy, { role: "assistant", text: r.reply, kannadaHint: r.kannada_hint, teach: r.teach }];
      });
      // On a retry the screen shows the correct sentence; say it so the learner can hear what to copy.
      const line = r.teach ? `${r.reply} ${r.teach.say_it}` : r.repeat === "retry" && r.correction ? `${r.reply} ${r.correction.corrected}` : r.reply;
      if (liveRef.current) {
        setSpeaking(true);
        void speak(line, "en");
        await waitUntilSilent();
        setSpeaking(false);
      } else say(line);
    },
    [session, turn, say, ensureSession],
  );

  const idleRef = useRef<() => void>(() => {});
  const badCount = useRef(0); // consecutive understandings that came back empty or failed
  const voice = useVoiceTurn({
    onFinal: (t, info) => {
      badCount.current = 0;
      void send(t, true, info.durationMs, undefined, info.language);
    },
    onIdle: () => idleRef.current(),
  });
  useEffect(() => {
    liveRef.current = live;
  }, [live]);

  // The Live loop: whenever nothing is happening, start listening again.
  useEffect(() => {
    if (!live) return;
    if (voice.error) {
      if (/permission|denied|not allowed|not supported|no microphone|not found/i.test(voice.error)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- a real microphone problem ends the hands-free chat
        setLive(false);
        return;
      }
      badCount.current += 1;
      voice.setError(null);
      if (badCount.current >= 3) {
        badCount.current = 0;
        setNotice("I could not hear you clearly. Check your microphone and tap Live to try again.");
        endLive();
        return;
      }
    }
    if (voice.listening || voice.speaking || voice.transcribing || turn.streaming || speaking || end.streaming) return;
    const id = setTimeout(() => void voice.start(), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- endLive is stable enough; voice is read each render
  }, [live, voice, turn.streaming, speaking, end.streaming]);

  function endLive() {
    setLive(false);
    voice.abort();
    stopSpeaking();
    setSpeaking(false);
  }

  // Nobody spoke for a while: stop by ourselves instead of listening forever.
  useEffect(() => {
    idleRef.current = () => {
      if (!liveRef.current) return;
      setNotice("I paused because it was quiet. Tap Live when you want to continue.");
      endLive();
    };
  });
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 12_000);
    return () => clearTimeout(id);
  }, [notice]);
  // A hidden tab for over a minute also ends Live.
  useEffect(() => {
    if (!live) return;
    let id: ReturnType<typeof setTimeout> | undefined;
    const onVis = () => {
      clearTimeout(id);
      if (document.hidden)
        id = setTimeout(() => {
          setNotice("I paused because the tab was in the background. Tap Live when you want to continue.");
          endLive();
        }, 60_000);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- endLive only touches refs and stable setters
  }, [live]);

  async function startLive(granted = false) {
    if (!consented && !granted) {
      wantLive.current = true;
      return setAskConsent(true);
    }
    stopSpeaking();
    setNotice(null);
    badCount.current = 0;
    setLive(true);
    if (turns.length === 0) {
      const hi = "Hi! I am listening. Say anything in English, Kannada or Telugu.";
      setSpeaking(true);
      void speak(hi, "en");
      await waitUntilSilent();
      setSpeaking(false);
    }
  }

  // Keep the newest message in view: new turns, every streamed word, review text, and the Live bar appearing.
  const streamed = turn.partial?.reply?.length ?? 0;
  const reviewText = end.partial?.went_well?.length ?? 0;
  useEffect(() => {
    // New content animates in and grows for a moment, so follow it to the true bottom again after it settles.
    const down = (smooth: boolean) => {
      const el = document.scrollingElement;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    };
    const id = requestAnimationFrame(() => down(true));
    const t1 = setTimeout(() => down(true), 350);
    const t2 = setTimeout(() => down(false), 900);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [turns.length, turn.streaming, streamed, report, end.streaming, reviewText, live, speaking]);

  async function pickTopic(key: string) {
    setStartError(null);
    setStarting(true);
    try {
      const s = (await ensureSession(key as TopicKey)) as Session & { opening?: string };
      if (s.opening) {
        setTurns([{ role: "assistant", text: s.opening }]);
        say(s.opening);
      }
    } catch (e) {
      setStartError(e as ApiError);
    } finally {
      setStarting(false);
    }
  }

  // Deep link (/talk?topic=movies, e.g. from the daily mission): start that topic once, after /me has loaded.
  const deepLinked = useRef(false);
  useEffect(() => {
    if (!me.data || deepLinked.current) return;
    deepLinked.current = true; // refs survive StrictMode's double effect, so this runs once
    const t = new URLSearchParams(window.location.search).get("topic");
    if (!t || !(TOPIC_KEYS as readonly string[]).includes(t)) return;
    window.history.replaceState(null, "", window.location.pathname); // a reload should not start another chat
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time start from the URL
    void pickTopic(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when /me arrives
  }, [me.data]);

  function micClick() {
    if (voice.listening) return voice.stop();
    if (!consented) return setAskConsent(true);
    stopSpeaking();
    void voice.start();
  }

  function submit() {
    const m = text.trim();
    if (!m || turn.streaming) return;
    setText("");
    stopSpeaking();
    void send(m, false, null);
  }

  async function finish() {
    if (!session) return;
    endLive();
    const d = await end.start(`/talk/sessions/${session.id}/end`);
    if (d?.report) setReport(d.report);
  }

  function newChat() {
    endLive();
    setSession(null);
    setTurns([]);
    setReport(null);
    setFailed(null);
    setText("");
    end.reset();
    turn.reset();
  }

  if (me.loading) return <LoadingBlock rows={4} />;
  if (me.error) return <ErrorRetry error={me.error} onRetry={me.reload} />;

  const learnerTurns = turns.filter((t) => t.role === "user").length;
  const busy = turn.streaming;
  const reviewing = end.streaming || !!report || !!end.data;
  const empty = turns.length === 0;
  const chips = focus.data?.focus ? [{ key: "focus", emoji: "🎯", label: "Today's focus", hint: focus.data.focus.topic }, ...CHIPS] : CHIPS;
  const placeholder = voice.transcribing ? "Understanding you…" : voice.listening ? "Listening…" : "Say or type anything";
  const liveStatus = speaking ? "Kalika is speaking" : busy ? "Thinking" : voice.transcribing ? "Understanding…" : voice.speaking ? "Hearing you" : voice.listening ? "Listening" : "Getting ready";
  const liveHint = voice.transcribing ? "Understanding you…" : voice.listening && !voice.speaking ? "Speak in English, ಕನ್ನಡ or తెలుగు" : speaking || busy ? "Hands-free chat is on" : "Just start talking";

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", minHeight: { xs: "calc(100dvh - 150px)", md: "calc(100dvh - 120px)" }, display: "flex", flexDirection: "column" }}>
      {!empty && (
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2, gap: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
            <Spark size={24} />
            <Typography noWrap sx={{ fontWeight: 600, fontSize: 18 }}>
              {session?.topicLabel ?? "Talk"}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
            <Button size="small" startIcon={<AddRounded />} onClick={newChat} disabled={busy || end.streaming}>
              New chat
            </Button>
            {!reviewing && (
              <Button size="small" variant="tonal" onClick={finish} disabled={busy || learnerTurns < 1}>
                Finish &amp; review
              </Button>
            )}
          </Stack>
        </Stack>
      )}

      <Box sx={{ flex: 1 }}>
        {empty && starting && <Thinking label="Starting your chat" note="Running on this computer, so it takes a little while." />}
        {empty && !starting && <Welcome chips={chips} onPick={(k) => void pickTopic(k)} />}
        {startError && (
          <Box sx={{ my: 2 }}>
            <ErrorRetry error={startError} />
          </Box>
        )}

        <Stack spacing={3} aria-live="polite" sx={{ pb: 3 }}>
          {turns.map((t, i) => {
            if (t.role === "user") return <UserMessage key={i} text={t.text} spoken={t.spoken} lang={t.lang} />;
            const prev = turns[i - 1];
            const u = prev?.role === "user" ? prev : null;
            return <TutorMessage key={i} text={t.text} teach={t.teach} kannadaHint={t.kannadaHint} correction={u?.correction} natural={u?.natural} original={u?.text} slips={u?.slips} />;
          })}
          {busy && (turn.partial?.reply ? <TutorMessage text={turn.partial.reply} streaming /> : <Thinking label="Thinking" note="Running on this computer, so it takes a little while." />)}
          {failed && turn.error && (
            <Alert
              severity="warning"
              action={
                <Button color="inherit" size="small" onClick={() => send(failed.text, failed.spoken, failed.durationMs)} sx={{ whiteSpace: "nowrap", minHeight: 44 }}>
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
            {(end.partial?.went_well || report) && <SessionReport report={report} partial={end.partial} onAgain={newChat} />}
          </Box>
        )}
        {end.error && !end.streaming && (
          <Box sx={{ mb: 3 }}>
            <ErrorRetry error={end.error} onRetry={finish} />
          </Box>
        )}
        <div ref={bottom} />
      </Box>

      {!reviewing && (
        <Box
          sx={{
            position: "sticky",
            bottom: { xs: "calc(84px + env(safe-area-inset-bottom))", md: 16 },
            zIndex: 2,
            pt: 1,
          }}
        >
          {voice.error && (
            <Alert severity="warning" onClose={() => voice.setError(null)} sx={{ mb: 1 }}>
              {voice.error}
            </Alert>
          )}
          <AnimatePresence>
            {notice && !live && (
              <Box key="notice" component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} sx={{ mb: 1 }}>
                <Alert severity="info" onClose={() => setNotice(null)} role="status">
                  {notice}
                </Alert>
              </Box>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {speaking && !live && (
              <Box key="stop" component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
                <Button
                  component={motion.button}
                  nativeButton
                                                      whileTap={{ scale: 0.88 }}
                  onClick={interrupt}
                  aria-label="Interrupt Kalika"
                  startIcon={<PanToolRounded sx={{ fontSize: 18 }} />}
                  sx={{ flexShrink: 0, borderRadius: 999, minHeight: 44, minWidth: 44, px: { xs: 1.25, sm: 2 }, color: "primary.contrastText", bgcolor: "primary.main", textTransform: "none", fontWeight: 700, "&:hover": { bgcolor: "primary.dark" }, "& .MuiButton-startIcon": { mx: { xs: 0, sm: "0 8px 0 -2px" } } }}
                >
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                    Interrupt
                  </Box>
                </Button>
              </Box>
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false}>
          {live ? (
            <Box
              key="live"
              component={motion.div}
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              sx={{ display: "flex", alignItems: "center", gap: 1.25, pl: 1.25, pr: 1, py: 1, minHeight: 64, borderRadius: 999, bgcolor: "surfaceContainer", border: 1, borderColor: "primary.main", boxShadow: "0 12px 32px -16px rgba(66,133,244,.55)" }}
            >
              <Box sx={{ position: "relative", width: 44, height: 44, flexShrink: 0, display: "grid", placeItems: "center" }}>
                {(voice.listening || speaking) && (
                  <Box
                    aria-hidden
                    component={motion.span}
                    initial={{ scale: 0.9, opacity: 0.55 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                    sx={{ position: "absolute", inset: 4, borderRadius: "50%", border: 2, borderColor: speaking ? "#9b72cb" : "#4285f4" }}
                  />
                )}
                <Box
                  aria-hidden
                  component={motion.div}
                  animate={speaking ? { scale: [0.9, 1.12, 0.9] } : busy || voice.transcribing ? { rotate: 360 } : voice.speaking ? { scale: 1.25 } : voice.listening ? { scale: [1, 1.08, 1] } : { scale: 0.85 }}
                  transition={speaking ? { duration: 0.9, repeat: Infinity } : busy || voice.transcribing ? { duration: 1.4, repeat: Infinity, ease: "linear" } : { duration: 1.8, repeat: Infinity }}
                  sx={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#4285f4,#9b72cb 55%,#d96570)" }}
                />
              </Box>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography aria-live="polite" noWrap sx={{ fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>
                  {liveStatus}
                </Typography>
                <Typography noWrap variant="body2" color="text.secondary" sx={{ lineHeight: 1.25 }}>
                  {liveHint}
                </Typography>
              </Box>
              <AnimatePresence initial={false}>{speaking && <Button
                component={motion.button}
                nativeButton
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileTap={{ scale: 0.88 }}
                onClick={interrupt}
                aria-label="Interrupt Kalika"
                startIcon={<PanToolRounded sx={{ fontSize: 18 }} />}
                sx={{ flexShrink: 0, borderRadius: 999, minHeight: 44, minWidth: 44, px: { xs: 1.25, sm: 2 }, color: "primary.contrastText", bgcolor: "primary.main", textTransform: "none", fontWeight: 700, "&:hover": { bgcolor: "primary.dark" }, "& .MuiButton-startIcon": { mx: { xs: 0, sm: "0 8px 0 -2px" } } }}
                >
                <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                  Interrupt
                </Box>
                </Button>}</AnimatePresence>
              <IconButton
                component={motion.button}
                nativeButton
                whileTap={{ scale: 0.85 }}
                onClick={endLive}
                aria-label="End live chat"
                sx={{ flexShrink: 0, width: 44, height: 44, bgcolor: "error.main", color: "error.contrastText", "&:hover": { bgcolor: "error.dark" } }}
              >
                <CloseRounded />
              </IconButton>
            </Box>
          ) : (
          <Box
            key="composer"
            component={motion.form}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            sx={{ px: 1.5, pt: 1, pb: 0.75, borderRadius: "28px", bgcolor: "surfaceContainer", border: 1, borderColor: voice.listening ? "primary.main" : "divider", boxShadow: "0 10px 30px -18px rgba(40,22,10,.45)", transition: "border-color 160ms" }}
          >
            <Box
              component="textarea"
              rows={1}
              value={voice.listening ? voice.interim : text}
              readOnly={voice.listening}
              placeholder={placeholder}
              aria-label="Your message"
              maxLength={800}
              onChange={(e) => {
                setText(e.target.value);
                e.currentTarget.style.height = "auto";
                e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 140)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
              sx={{ display: "block", width: "100%", boxSizing: "border-box", border: 0, outline: 0, resize: "none", bgcolor: "transparent", color: "text.primary", font: "inherit", fontSize: 17, lineHeight: 1.5, px: 1, py: 1, minHeight: 44, maxHeight: 140, "&::placeholder": { color: "text.disabled" } }}
            />
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Box />
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                {voice.supported && (
                  <Button component={motion.button} nativeButton whileTap={{ scale: 0.88 }} whileHover={{ scale: 1.05 }} onClick={() => void startLive()} disabled={busy} startIcon={<GraphicEqRounded />} aria-label="Start a live conversation" sx={{ minHeight: 44, borderRadius: 999, px: 2, textTransform: "none", fontWeight: 700, color: "primary.contrastText", bgcolor: "primary.main", "&:hover": { bgcolor: "primary.dark" } }}>
                    Live
                  </Button>
                )}
                {voice.supported && (
                  <IconButton
                    component={motion.button} nativeButton
                    whileTap={{ scale: 0.86 }}
                    onClick={micClick}
                    disabled={busy}
                    aria-label={voice.listening ? "Stop and send" : "Speak"}
                    sx={{ width: 44, height: 44, color: voice.listening ? "primary.contrastText" : "text.primary", bgcolor: voice.listening ? "primary.main" : "transparent", "&:hover": { bgcolor: voice.listening ? "primary.dark" : "surfaceContainerHigh" }, animation: voice.listening ? "klRing 1.4s ease-out infinite" : "none", "@keyframes klRing": { "0%": { boxShadow: "0 0 0 0 rgba(217,101,112,.5)" }, "100%": { boxShadow: "0 0 0 14px rgba(217,101,112,0)" } } }}
                  >
                    {voice.listening ? <StopRounded /> : <MicRounded />}
                  </IconButton>
                )}
                <IconButton component={motion.button} nativeButton whileTap={{ scale: 0.82, rotate: -12 }} type="submit" aria-label="Send" disabled={busy || voice.listening || !text.trim()} sx={{ width: 44, height: 44, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" } }}>
                  <ArrowUpwardRounded />
                </IconButton>
              </Stack>
            </Stack>
          </Box>
          )}
          </AnimatePresence>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", px: 1.5, mt: 0.75, gap: 1, flexWrap: "wrap" }}>
            <Typography variant="caption" color="text.disabled">
              Tap Live to talk hands-free in English, ಕನ್ನಡ or తెలుగు.
            </Typography>
            <Button
              onClick={() => {
                const v = !voiceOn;
                setVoiceOn(v);
                localStorage.setItem(VOICE_KEY, v ? "on" : "off");
                if (!v) stopSpeaking();
              }}
              sx={{ minHeight: 44, textTransform: "none", color: "text.secondary" }}
            >
              Read replies aloud: {voiceOn ? "On" : "Off"}
            </Button>
          </Stack>
        </Box>
      )}

      <MicConsent
        open={askConsent}
        onClose={() => setAskConsent(false)}
        onAllowed={() => {
          setConsent(true);
          setAskConsent(false);
          if (wantLive.current) {
            wantLive.current = false;
            void startLive(true);
          } else void voice.start();
        }}
        onError={(m) => voice.setError(m)}
      />
    </Box>
  );
}
