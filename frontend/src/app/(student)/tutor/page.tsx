"use client";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SendOutlined from "@mui/icons-material/SendOutlined";
import Correction, { TutorResult } from "@/components/Correction";
import { Empty, ErrorRetry, PageHeader, Spinner } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Mode = "correct" | "explain" | "questions" | "free";
const MODES: { v: Mode; l: string; hint: string }[] = [
  { v: "correct", l: "Correct my sentence", hint: "Type a sentence you want checked" },
  { v: "explain", l: "Explain a concept", hint: "e.g. When do I use 'the'?" },
  { v: "questions", l: "Ask me questions", hint: "Say 'start' to get a practice question" },
  { v: "free", l: "Free conversation", hint: "Chat about anything" },
];

type Msg = { role: "user" | "assistant"; text: string; data?: TutorResult; degraded?: boolean };
type Sessions = { sessions: { id: string; title: string; mode: string }[] };

export default function Page() {
  const [mode, setMode] = useState<Mode>("correct");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const sessions = useApi<Sessions>("/tutor/sessions");
  const end = useRef<HTMLDivElement>(null);
  const lastSent = useRef("");

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  async function send(message = text) {
    if (!message.trim() || busy) return;
    lastSent.current = message;
    setBusy(true);
    setError(null);
    setText("");
    setMsgs((m) => (m.at(-1)?.role === "user" && m.at(-1)?.text === message ? m : [...m, { role: "user", text: message }]));
    try {
      const r = await api<{ sessionId: string; degraded: boolean; result: TutorResult }>("/tutor/chat", { method: "POST", json: { sessionId, mode, message } });
      setSessionId(r.sessionId);
      setMsgs((m) => [...m, { role: "assistant", text: r.result.reply, data: r.result, degraded: r.degraded }]);
      void sessions.reload();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  async function open(id: string) {
    const s = await api<{ id: string; mode: Mode; turns: { role: "user" | "assistant"; text: string; data?: TutorResult }[] }>(`/tutor/sessions/${id}`);
    setSessionId(s.id);
    setMode(s.mode);
    setMsgs(s.turns.map((t) => ({ role: t.role, text: t.text, data: t.data })));
  }

  return (
    <>
      <title>AI Tutor · English Tutor</title>
      <PageHeader
        title="AI Tutor"
        subtitle="Ask, practise and get corrections explained simply."
        action={
          <Button
            variant="tonal"
            onClick={() => {
              setSessionId(undefined);
              setMsgs([]);
              setError(null);
            }}
          >
            New chat
          </Button>
        }
      />
      <Stack spacing={2} sx={{ maxWidth: 820 }}>
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }} role="radiogroup" aria-label="Tutor mode">
          {MODES.map((m) => (
            <Chip key={m.v} label={m.l} onClick={() => setMode(m.v)} color={mode === m.v ? "primary" : "default"} variant={mode === m.v ? "filled" : "outlined"} role="radio" aria-checked={mode === m.v} sx={{ minHeight: 40 }} />
          ))}
        </Stack>

        {sessions.data && sessions.data.sessions.length > 0 && msgs.length === 0 && (
          <Stack spacing={1}>
            <Typography variant="overline" color="text.secondary">
              Recent chats
            </Typography>
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
              {sessions.data.sessions.slice(0, 6).map((s) => (
                <Chip key={s.id} label={s.title || "Chat"} onClick={() => open(s.id)} variant="outlined" />
              ))}
            </Stack>
          </Stack>
        )}

        <Stack spacing={2} aria-live="polite">
          {msgs.length === 0 && <Empty>{MODES.find((m) => m.v === mode)?.hint}</Empty>}
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <Box key={i} sx={{ alignSelf: "flex-end", maxWidth: "85%", px: 2, py: 1.25, borderRadius: "20px 20px 4px 20px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", overflowWrap: "anywhere" }}>
                {m.text}
              </Box>
            ) : m.data ? (
              <Correction key={i} r={m.data} degraded={m.degraded} />
            ) : (
              <Box key={i} sx={{ p: 2, borderRadius: 3, bgcolor: "surfaceContainerLow" }}>
                {m.text}
              </Box>
            ),
          )}
          {busy && <Spinner label="Tutor is thinking…" />}
          {error && <ErrorRetry error={error} onRetry={() => send(lastSent.current)} />}
          <div ref={end} />
        </Stack>

        <Stack direction="row" spacing={1} sx={{ position: "sticky", bottom: { xs: "calc(88px + 72px + env(safe-area-inset-bottom))", md: 16 }, bgcolor: "background.default", py: 1, alignItems: "flex-end" }}>
          <TextField
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={MODES.find((m) => m.v === mode)?.hint}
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
          <IconButton color="primary" onClick={() => send()} disabled={busy || !text.trim()} aria-label="Send" sx={{ bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, width: 56, height: 56 }}>
            <SendOutlined />
          </IconButton>
        </Stack>
      </Stack>
    </>
  );
}
