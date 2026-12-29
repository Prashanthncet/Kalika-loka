"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import LiveDock from "@/components/live/LiveDock";
import { useLiveVoice, useReplyVoice, type LiveVoice } from "@/components/live/useLiveVoice";
import { Spark, TutorMessage, UserMessage, Welcome } from "@/components/talk/GeminiChat";
import SessionReport from "@/components/talk/SessionReport";
import type { Focus, TalkReply, TalkReport, UiTurn } from "@/components/talk/types";
import { ErrorRetry, LoadingBlock, Thinking } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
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
  const reply = useReplyVoice(VOICE_KEY);
  const sayAloud = reply.say;
  const lvRef = useRef<LiveVoice | null>(null);
  const [startError, setStartError] = useState<ApiError | null>(null);
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState<{ text: string; spoken: boolean; durationMs: number | null } | null>(null);
  const [report, setReport] = useState<TalkReport | null>(null);
  const turn = useStream<TalkReply>();
  const end = useStream<EndData>();
  const bottom = useRef<HTMLDivElement>(null);
  const creating = useRef<Promise<Session> | null>(null);

  const consented = consent ?? me.data?.audioConsent ?? false;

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
      void sayAloud(line, !!lvRef.current?.liveRef.current);
    },
    [session, turn, sayAloud, ensureSession],
  );

  const lv = useLiveVoice({
    reply,
    busy: turn.streaming || end.streaming,
    consented,
    onConsented: () => setConsent(true),
    greeting: turns.length === 0 ? "Hi! I am listening. Say anything in English, Kannada or Telugu." : null,
    onFinal: (t, info) => void send(t, true, info.durationMs, undefined, info.language),
  });
  useEffect(() => {
    lvRef.current = lv;
  });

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
  }, [turns.length, turn.streaming, streamed, report, end.streaming, reviewText, lv.live, reply.speaking]);

  async function pickTopic(key: string) {
    setStartError(null);
    setStarting(true);
    try {
      const s = (await ensureSession(key as TopicKey)) as Session & { opening?: string };
      if (s.opening) {
        setTurns([{ role: "assistant", text: s.opening }]);
        void sayAloud(s.opening);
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

  function submit() {
    const m = text.trim();
    if (!m || turn.streaming) return;
    setText("");
    reply.interrupt();
    void send(m, false, null);
  }

  async function finish() {
    if (!session) return;
    lv.endLive();
    const d = await end.start(`/talk/sessions/${session.id}/end`);
    if (d?.report) setReport(d.report);
  }

  function newChat() {
    lv.endLive();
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

      {!reviewing && <LiveDock lv={lv} reply={reply} text={text} setText={setText} onSubmit={submit} busy={busy} />}
    </Box>
  );
}
