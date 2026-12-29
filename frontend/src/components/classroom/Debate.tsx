"use client";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { AnimatePresence, motion } from "motion/react";
import Recorder from "@/components/Recorder";
import { ErrorRetry, Eyebrow, Tag, Thinking } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import { useStream } from "@/lib/stream";
import type { Speaker } from "./lesson";
import { Person, STAGE_ACCENT, STAGE_MUTED, STAGE_TEXT } from "./Stage";
import { speakLine } from "./voice";

export const MOTIONS = [
  "Online classes are better than offline classes",
  "Mobile phones should be allowed in college classrooms",
  "Students should learn English from primary school",
  "Social media does more harm than good to students",
  "Every college student should do a part-time job",
];

type Turn = { speaker: "moderator" | "opponent" | "student"; text: string };
type Feedback = { summary: string; strengths: string[]; phrases: string[]; corrections: { original: string; corrected: string; why: string }[] };
type Debate = { id: string; motion: string; side: "for" | "against"; rounds: number; status: "open" | "finished"; turns: Turn[]; feedback?: Feedback | null };
type Me = { audioConsent: boolean };

const VOICE: Record<Turn["speaker"], Speaker> = { moderator: "teacher", opponent: "rohan", student: "student" };
const NAME: Record<Turn["speaker"], string> = { moderator: "Ms. Kavya · moderator", opponent: "Rohan", student: "You" };

export default function DebateRoom() {
  const [debate, setDebate] = useState<Debate | null>(null);
  const [motionText, setMotionText] = useState(MOTIONS[0]);
  const [side, setSide] = useState<"for" | "against">("for");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const past = useApi<{ debates: { id: string; motion: string; side: string; status: string }[] }>("/classroom/debates");

  async function begin() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ debate: Debate }>("/classroom/debates", { method: "POST", json: { motion: motionText.trim(), side } });
      setDebate(r.debate);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }
  async function open(id: string) {
    try {
      setDebate((await api<{ debate: Debate }>(`/classroom/debates/${id}`)).debate);
    } catch (e) {
      setError(e as ApiError);
    }
  }

  if (debate) return <Room key={debate.id} initial={debate} onExit={() => { setDebate(null); void past.reload(); }} />;

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1.3fr) minmax(0,1fr)" }, gap: 3 }}>
      <Box>
        <Eyebrow>Roundtable debate</Eyebrow>
        <Typography variant="h4" component="h2" sx={{ mt: 0.5 }}>
          Pick a motion, pick a <em>side</em>
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 560 }}>
          Rohan argues the other side and Ms. Kavya moderates. Three rounds, each speech under a minute. At the end you get feedback on your English: useful debate phrases and one or two corrections, saved to My mistakes.
        </Typography>
        <Stack spacing={1} sx={{ mt: 2.5 }}>
          {MOTIONS.map((m) => (
            <Box
              key={m}
              component="button"
              type="button"
              onClick={() => setMotionText(m)}
              aria-pressed={motionText === m}
              sx={{ all: "unset", boxSizing: "border-box", cursor: "pointer", px: 2, py: 1.5, minHeight: 48, borderRadius: "16px", border: 1, borderColor: motionText === m ? "primary.main" : "divider", bgcolor: motionText === m ? "primaryContainer.main" : "transparent", fontWeight: 650, fontSize: 15, transition: "all 150ms", "&:hover": { borderColor: "text.secondary" }, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" } }}
            >
              “{m}”
            </Box>
          ))}
          <TextField label="Or write your own motion" value={motionText} onChange={(e) => setMotionText(e.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} sx={{ mt: 1 }} />
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2.5, alignItems: { sm: "center" } }}>
          <ToggleButtonGroup exclusive value={side} onChange={(_, v) => v && setSide(v)} color="primary" aria-label="Your side" sx={{ "& .MuiToggleButtonGroup-grouped": { border: 1, borderColor: "divider", borderRadius: "100px !important", px: 3, minHeight: 44 } }}>
            <ToggleButton value="for">I agree (for)</ToggleButton>
            <ToggleButton value="against">I disagree (against)</ToggleButton>
          </ToggleButtonGroup>
          <Button variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={begin} disabled={busy || motionText.trim().length < 8}>
            Start the debate
          </Button>
        </Stack>
        {error && <Box sx={{ mt: 2 }}><ErrorRetry error={error} /></Box>}
      </Box>
      <Box>
        <RoundtablePreview />
        {!!past.data?.debates.length && (
          <Box sx={{ mt: 3 }}>
            <Eyebrow color="text.secondary">Your recent debates</Eyebrow>
            <Stack spacing={1} sx={{ mt: 1 }}>
              {past.data.debates.slice(0, 4).map((d) => (
                <Box key={d.id} component="button" type="button" onClick={() => open(d.id)} sx={{ all: "unset", cursor: "pointer", boxSizing: "border-box", px: 2, py: 1.25, minHeight: 44, borderRadius: "14px", border: 1, borderColor: "divider", display: "flex", gap: 1, alignItems: "center", "&:hover": { borderColor: "text.secondary" } }}>
                  <Typography sx={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{d.motion}</Typography>
                  <Tag tone={d.status === "finished" ? "sage" : "line"}>{d.status === "finished" ? "Feedback" : "Continue"}</Tag>
                </Box>
              ))}
            </Stack>
          </Box>
        )}
      </Box>
    </Box>
  );
}

function RoundtablePreview() {
  return (
    <Box sx={{ borderRadius: "28px", bgcolor: "espresso", backgroundImage: "radial-gradient(80% 70% at 50% -10%, rgba(226,147,88,.32), transparent 65%)", p: 3, color: STAGE_TEXT }}>
      <Box sx={{ position: "relative", height: 220, display: "grid", placeItems: "center" }}>
        <Box sx={{ width: 150, height: 150, borderRadius: "50%", border: "1px dashed rgba(244,238,228,.25)", display: "grid", placeItems: "center" }}>
          <Typography className="serif" sx={{ fontSize: 20, color: STAGE_MUTED, textAlign: "center" }}>the<br />roundtable</Typography>
        </Box>
        <Box sx={{ position: "absolute", top: 0 }}><Person who="teacher" size={56} /></Box>
        <Box sx={{ position: "absolute", left: { xs: 0, sm: 16 }, bottom: 0 }}><Person who="rohan" size={52} /></Box>
        <Box sx={{ position: "absolute", right: { xs: 0, sm: 16 }, bottom: 0 }}><Person who="student" size={52} /></Box>
      </Box>
    </Box>
  );
}

function Room({ initial, onExit }: { initial: Debate; onExit: () => void }) {
  const me = useApi<Me>("/me");
  const [d, setD] = useState(initial);
  const [text, setText] = useState("");
  const [voice, setVoice] = useState(true);
  const [speaking, setSpeaking] = useState<Turn["speaker"] | null>(null);
  const turn = useStream<{ text: string; opponent: string; moderator: string; round: number; done: boolean }>();
  const fb = useStream<Feedback>();
  const end = useRef<HTMLDivElement>(null);
  const ac = useRef<AbortController | null>(null);
  const kicked = useRef(false);

  const studentTurns = d.turns.filter((t) => t.speaker === "student").length;
  const opponentTurns = d.turns.filter((t) => t.speaker === "opponent").length;
  const roundsDone = studentTurns >= d.rounds && opponentTurns > studentTurns;
  const feedback = d.feedback ?? fb.data ?? null;
  const stuck = !turn.streaming && !turn.error && d.status === "open" && opponentTurns === studentTurns && opponentTurns > 0;
  const yourTurn = !turn.streaming && opponentTurns > studentTurns && !roundsDone && d.status === "open";

  async function speakAll(lines: Turn[]) {
    if (!voice) return;
    ac.current?.abort();
    const c = new AbortController();
    ac.current = c;
    for (const l of lines) {
      if (c.signal.aborted) break;
      setSpeaking(l.speaker);
      await speakLine({ speaker: VOICE[l.speaker], text: l.text }, { rate: 1, muted: false, signal: c.signal });
    }
    setSpeaking(null);
  }
  useEffect(() => () => ac.current?.abort(), []);

  async function exchange(student?: string) {
    if (student) setD((x) => ({ ...x, turns: [...x.turns, { speaker: "student", text: student }] }));
    setText("");
    const r = await turn.start(`/classroom/debates/${d.id}/turn`, student ? { text: student } : {});
    if (r) {
      const lines: Turn[] = [
        { speaker: "opponent", text: r.opponent },
        { speaker: "moderator", text: r.moderator },
      ];
      setD((x) => ({ ...x, turns: [...x.turns, ...lines] }));
      void speakAll(lines);
    }
  }

  // Rohan opens as soon as the room opens (one model call).
  useEffect(() => {
    if (kicked.current || initial.status !== "open" || initial.turns.some((t) => t.speaker === "opponent")) return;
    kicked.current = true;
    void speakAll([initial.turns[0]]);
    void exchange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [d.turns.length, feedback]);

  async function getFeedback() {
    const r = await fb.start(`/classroom/debates/${d.id}/finish`);
    if (r) {
      setD((x) => ({ ...x, status: "finished", feedback: r }));
      void speakAll([{ speaker: "moderator", text: r.summary }]);
    }
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: 2, flexWrap: "wrap", rowGap: 1 }}>
        <Button onClick={() => { ac.current?.abort(); onExit(); }} sx={{ color: "text.secondary", ml: -1 }}>← Motions</Button>
        <Stack direction="row" spacing={1}>
          <Tag tone="accent">You: {d.side === "for" ? "for" : "against"}</Tag>
          <Tag>{d.status === "finished" ? "Finished" : `Round ${Math.min(studentTurns + (yourTurn ? 1 : 0), d.rounds) || 1} of ${d.rounds}`}</Tag>
          <Button size="small" onClick={() => { setVoice((v) => !v); ac.current?.abort(); }} sx={{ color: "text.secondary" }}>{voice ? "Voice on" : "Voice off"}</Button>
        </Stack>
      </Stack>

      <Box sx={{ borderRadius: { xs: "24px", md: "32px" }, bgcolor: "espresso", backgroundImage: "radial-gradient(90% 60% at 50% -10%, rgba(226,147,88,.3), transparent 65%)", color: STAGE_TEXT, p: { xs: 2, md: 3.5 } }}>
        <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: STAGE_ACCENT }}>The motion</Typography>
        <Typography className="serif" sx={{ fontSize: { xs: 24, md: 32 }, lineHeight: 1.15, color: STAGE_TEXT, mt: 0.5 }}>“{d.motion}”</Typography>
        <Stack direction="row" sx={{ justifyContent: "space-around", my: { xs: 2, md: 3 } }}>
          <Person who="rohan" speaking={speaking === "opponent"} thinking={turn.streaming} size={54} />
          <Person who="teacher" speaking={speaking === "moderator"} thinking={fb.streaming} size={62} />
          <Person who="student" speaking={false} size={54} />
        </Stack>

        <Stack spacing={1.25} aria-live="polite">
          <AnimatePresence initial={false}>
            {d.turns.map((t, i) => (
              <Bubble key={i} t={t} />
            ))}
          </AnimatePresence>
          {turn.streaming && <Bubble t={{ speaker: "opponent", text: turn.text || "…" }} live />}
        </Stack>
        <div ref={end} />
      </Box>

      {turn.error && <Box sx={{ mt: 2 }}><ErrorRetry error={turn.error} onRetry={() => exchange()} /></Box>}
      {stuck && <Button variant="contained" sx={{ mt: 2 }} onClick={() => exchange()}>Ask Rohan to reply</Button>}
      {turn.streaming && <Box sx={{ mt: 2 }}><Thinking label="Rohan is preparing his argument" note="Runs on this computer: about 15–30 seconds. Words appear as he writes." /></Box>}

      {yourTurn && (
        <Box component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} sx={{ mt: 2.5, p: { xs: 2, md: 2.5 }, borderRadius: "22px", border: 1, borderColor: "divider", bgcolor: "surfaceContainerLow" }}>
          <Typography sx={{ fontWeight: 750 }}>{studentTurns === 0 ? "Your opening argument" : studentTurns === d.rounds - 1 ? "Your closing rebuttal" : "Your rebuttal"}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Speak or type 2–4 sentences. Try: “I see your point, but…”, “For example…”, “That is why I believe…”.</Typography>
          <Recorder audioConsent={!!me.data?.audioConsent} label="Speak your argument" onTranscript={(t) => setText((x) => (x ? `${x} ${t}` : t))} />
          <TextField multiline minRows={3} fullWidth value={text} onChange={(e) => setText(e.target.value)} placeholder="I disagree, because…" slotProps={{ htmlInput: { maxLength: 800 } }} sx={{ mt: 1.5 }} />
          <Button variant="contained" size="large" onClick={() => exchange(text.trim())} disabled={text.trim().length < 3} sx={{ mt: 1.5, width: { xs: "100%", sm: "auto" } }}>
            Speak
          </Button>
        </Box>
      )}

      {roundsDone && !feedback && (
        <Box sx={{ mt: 2.5 }}>
          {fb.streaming ? (
            <Thinking label="Ms. Kavya is writing your feedback" note="About 30–50 seconds on this computer." />
          ) : (
            <Button variant="contained" size="large" onClick={getFeedback}>Get my feedback</Button>
          )}
          {fb.error && <Box sx={{ mt: 2 }}><ErrorRetry error={fb.error} onRetry={getFeedback} /></Box>}
          {fb.streaming && fb.partial?.summary && <Typography className="serif" sx={{ mt: 2, fontSize: 20 }}>{fb.partial.summary}</Typography>}
        </Box>
      )}

      {feedback && <FeedbackCard f={feedback} onAgain={onExit} />}
    </Box>
  );
}

function Bubble({ t, live }: { t: Turn; live?: boolean }) {
  const mine = t.speaker === "student";
  const mod = t.speaker === "moderator";
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} sx={{ display: "flex", justifyContent: mod ? "center" : mine ? "flex-end" : "flex-start" }}>
      <Box sx={{ maxWidth: { xs: "92%", md: mod ? "80%" : "70%" }, px: 2, py: 1.25, borderRadius: "18px", bgcolor: mine ? "primary.main" : mod ? "transparent" : "rgba(255,255,255,.08)", border: mod ? "1px dashed rgba(244,238,228,.22)" : "1px solid rgba(255,255,255,.1)", color: mine ? "#fff" : STAGE_TEXT, textAlign: mod ? "center" : "left" }}>
        <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: mine ? "rgba(255,255,255,.8)" : STAGE_ACCENT }}>{NAME[t.speaker]}</Typography>
        <Typography className={mod ? "serif" : undefined} sx={{ fontSize: mod ? 17 : 15.5, lineHeight: 1.45, color: "inherit" }}>
          {t.text}
          {live && <Box component="span" sx={{ display: "inline-block", width: 7, height: 15, ml: 0.5, bgcolor: STAGE_ACCENT, verticalAlign: "text-bottom" }} />}
        </Typography>
      </Box>
    </Box>
  );
}

function FeedbackCard({ f, onAgain }: { f: Feedback; onAgain: () => void }) {
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} sx={{ mt: 3, p: { xs: 2.25, md: 3.5 }, borderRadius: "26px", border: 1, borderColor: "divider", bgcolor: "surfaceContainerLow" }}>
      <Eyebrow>Moderator&apos;s feedback</Eyebrow>
      <Typography className="serif" sx={{ fontSize: { xs: 21, md: 25 }, lineHeight: 1.3, mt: 0.5 }}>{f.summary}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 3, mt: 2.5 }}>
        <Box>
          {!!f.strengths.length && (
            <>
              <Typography sx={{ fontWeight: 750, mb: 0.75 }}>What worked</Typography>
              {f.strengths.map((s, i) => <Typography key={i} color="text.secondary" sx={{ mb: 0.5 }}>• {s}</Typography>)}
            </>
          )}
          {!!f.phrases.length && (
            <>
              <Typography sx={{ fontWeight: 750, mt: 2, mb: 1 }}>Debate phrases to try</Typography>
              <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
                {f.phrases.map((p) => <Tag key={p} tone="sage" sx={{ height: "auto", py: 0.5, whiteSpace: "normal" }}>{p}</Tag>)}
              </Stack>
            </>
          )}
        </Box>
        <Box>
          <Typography sx={{ fontWeight: 750, mb: 1 }}>Corrections</Typography>
          {f.corrections.length ? (
            f.corrections.map((c, i) => (
              <Box key={i} sx={{ mb: 1.5, p: 1.5, borderRadius: "14px", bgcolor: "surfaceContainer" }}>
                <Typography sx={{ textDecoration: "line-through", color: "text.secondary" }}>{c.original}</Typography>
                <Typography sx={{ fontWeight: 700, color: "sage.main" }}>{c.corrected}</Typography>
                {c.why && <Typography variant="body2" color="text.secondary">{c.why}</Typography>}
              </Box>
            ))
          ) : (
            <Typography color="text.secondary">No clear mistakes found in what you wrote. Nice!</Typography>
          )}
          {!!f.corrections.length && <Typography variant="caption" color="text.disabled">Saved to My mistakes for review.</Typography>}
        </Box>
      </Box>
      <Button variant="outlined" onClick={onAgain} sx={{ mt: 2.5 }}>Debate another motion</Button>
    </Box>
  );
}
