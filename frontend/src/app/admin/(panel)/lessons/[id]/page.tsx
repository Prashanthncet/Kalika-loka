"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { api, ApiError, label, useApi } from "@/lib/client";
import { LEVELS } from "@/lib/levels";

type Q = { id?: string; type: "mcq" | "fill"; prompt: string; options: string[]; answer: string; explanation: string; difficulty: number };
type Lesson = { slug: string; title: string; level: string; topic: string; order: number; explanation: string; examples: { en: string; note: string }[]; kannadaHint: string; estimatedMinutes: number; published: boolean };
type Detail = { lesson: Lesson & { id: string }; questions: (Q & { id: string })[] };

const blankQ: Q = { type: "mcq", prompt: "", options: ["", "", ""], answer: "", explanation: "", difficulty: 1 };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, error, loading, reload } = useApi<Detail>(`/admin/lessons/${id}`);
  const [l, setL] = useState<Lesson | null>(null);
  const [examplesText, setExamplesText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [q, setQ] = useState<Q | null>(null);
  const [qErr, setQErr] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setL(data.lesson);
    setExamplesText(data.lesson.examples.map((e) => `${e.en} | ${e.note}`).join("\n"));
  }, [data]);

  async function save() {
    if (!l) return;
    setMsg(null);
    const examples = examplesText
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => {
        const [en, ...note] = x.split("|");
        return { en: en.trim(), note: note.join("|").trim() };
      });
    try {
      await api(`/admin/lessons/${id}`, { method: "PUT", json: { slug: l.slug, title: l.title, level: l.level, topic: l.topic, order: Number(l.order), explanation: l.explanation, examples, kannadaHint: l.kannadaHint, estimatedMinutes: Number(l.estimatedMinutes), published: l.published } });
      setMsg({ ok: true, text: "Saved." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }

  async function saveQ() {
    if (!q) return;
    setQErr(null);
    const body = { ...q, options: q.type === "mcq" ? q.options.map((o) => o.trim()).filter(Boolean) : [], id: undefined };
    try {
      if (q.id) await api(`/admin/questions/${q.id}`, { method: "PUT", json: body });
      else await api(`/admin/lessons/${id}/questions`, { method: "POST", json: body });
      setQ(null);
      reload();
    } catch (e) {
      setQErr(e as ApiError);
    }
  }

  async function delQ(qid: string) {
    if (!confirm("Delete this question?")) return;
    await api(`/admin/questions/${qid}`, { method: "DELETE" });
    reload();
  }

  async function delLesson() {
    if (!confirm("Delete this lesson and all its questions?")) return;
    await api(`/admin/lessons/${id}`, { method: "DELETE" });
    router.replace("/admin/lessons");
  }

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorRetry error={error} onRetry={reload} />;
  if (!l || !data) return null;
  const set = <K extends keyof Lesson>(k: K, v: Lesson[K]) => setL({ ...l, [k]: v });

  return (
    <>
      <title>{`${l.title} · Admin`}</title>
      <Button component={Link} href="/admin/lessons" sx={{ mb: 1 }}>← Lessons</Button>
      <PageHeader eyebrow="Admin · Edit lesson" title={l.title} action={<Button color="error" onClick={delLesson}>Delete lesson</Button>} />
      <Stack spacing={4}>
        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField label="Title" value={l.title} onChange={(e) => set("title", e.target.value)} />
              <TextField label="Slug" value={l.slug} onChange={(e) => set("slug", e.target.value)} />
            </Stack>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField select label="Level" value={l.level} onChange={(e) => set("level", e.target.value)}>
                {LEVELS.map((x) => <MenuItem key={x} value={x}>{label(x)}</MenuItem>)}
              </TextField>
              <TextField label="Topic" value={l.topic} onChange={(e) => set("topic", e.target.value)} />
              <TextField label="Order" type="number" value={l.order} onChange={(e) => set("order", Number(e.target.value))} />
              <TextField label="Minutes" type="number" value={l.estimatedMinutes} onChange={(e) => set("estimatedMinutes", Number(e.target.value))} />
            </Stack>
            <TextField label="Explanation (blank line = new paragraph)" value={l.explanation} onChange={(e) => set("explanation", e.target.value)} multiline minRows={5} />
            <TextField label="Examples (one per line: sentence | note)" value={examplesText} onChange={(e) => setExamplesText(e.target.value)} multiline minRows={3} />
            <TextField label="Kannada hint" value={l.kannadaHint} onChange={(e) => set("kannadaHint", e.target.value)} multiline minRows={2} slotProps={{ htmlInput: { lang: "kn" } }} />
            <FormControlLabel control={<Switch checked={l.published} onChange={(e) => set("published", e.target.checked)} />} label="Published (visible to students)" />
            {msg && <Alert severity={msg.ok ? "success" : "error"}>{msg.text}</Alert>}
            <Button variant="contained" onClick={save} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>Save lesson</Button>
          </Stack>
        </Card>

        <Box>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h4" component="h2">Questions ({data.questions.length})</Typography>
            <Button variant="tonal" onClick={() => setQ({ ...blankQ })}>Add question</Button>
          </Stack>
          <Stack spacing={1.5}>
            {data.questions.map((x) => (
              <Card key={x.id} sx={{ p: 2 }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ mb: 0.5 }}>
                      <Chip size="small" label={x.type === "mcq" ? "Multiple choice" : "Fill in"} />
                      <Chip size="small" label={`Difficulty ${x.difficulty}`} />
                    </Stack>
                    <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{x.prompt}</Typography>
                    <Typography variant="body2" color="text.secondary">Answer: {x.answer}{x.type === "mcq" && ` · Options: ${x.options.join(", ")}`}</Typography>
                    <Typography variant="body2" color="text.secondary">{x.explanation}</Typography>
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ alignSelf: { sm: "flex-start" } }}>
                    <Button size="small" onClick={() => setQ({ ...x, options: x.type === "mcq" ? x.options : ["", "", ""] })}>Edit</Button>
                    <Button size="small" color="error" onClick={() => delQ(x.id)}>Delete</Button>
                  </Stack>
                </Stack>
              </Card>
            ))}
          </Stack>
        </Box>
      </Stack>

      <Dialog open={!!q} onClose={() => setQ(null)} fullWidth maxWidth="sm">
        <DialogTitle>{q?.id ? "Edit question" : "Add question"}</DialogTitle>
        {q && (
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {qErr && <ErrorRetry error={qErr} />}
              <TextField select label="Type" value={q.type} onChange={(e) => setQ({ ...q, type: e.target.value as Q["type"] })}>
                <MenuItem value="mcq">Multiple choice</MenuItem>
                <MenuItem value="fill">Fill in the blank</MenuItem>
              </TextField>
              <TextField label="Prompt" value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} multiline />
              {q.type === "mcq" && q.options.map((o, i) => (
                <TextField key={i} label={`Option ${i + 1}`} value={o} onChange={(e) => setQ({ ...q, options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
              ))}
              {q.type === "mcq" && <Button onClick={() => setQ({ ...q, options: [...q.options, ""] })} sx={{ alignSelf: "flex-start" }}>Add option</Button>}
              <TextField label={q.type === "mcq" ? "Correct answer (must match an option exactly)" : "Accepted answers (separate alternatives with |)"} value={q.answer} onChange={(e) => setQ({ ...q, answer: e.target.value })} />
              <TextField label="Explanation shown after answering" value={q.explanation} onChange={(e) => setQ({ ...q, explanation: e.target.value })} multiline />
              <TextField select label="Difficulty" value={q.difficulty} onChange={(e) => setQ({ ...q, difficulty: Number(e.target.value) })}>
                {[1, 2, 3].map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </TextField>
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setQ(null)}>Cancel</Button>
          <Button variant="contained" onClick={saveQ} disabled={!q?.prompt || !q?.answer || !q?.explanation}>Save</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
