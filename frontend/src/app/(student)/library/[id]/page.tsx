"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import { motion } from "motion/react";
import AskPanel from "@/components/library/AskPanel";
import ChapterPanel from "@/components/library/ChapterPanel";
import NotesPanel from "@/components/library/NotesPanel";
import Reader from "@/components/library/Reader";
import { type Focus, type FullDoc, KIND_LABEL, type Note, readMinutes, type Source } from "@/components/library/types";
import { ErrorRetry, Eyebrow, LoadingBlock } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

const TABS = ["Read", "Ask", "Chapter", "Notes"] as const;

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const doc = useApi<FullDoc>(`/library/docs/${id}?full=1`);
  const [tab, setTab] = useState(0);
  const at = Number(search.get("at"));
  const [focus, setFocus] = useState<Focus | null>(() => (search.get("at") && Number.isFinite(at) ? { start: at, end: at + Math.max(1, Number(search.get("len")) || 80), key: 1 } : null));
  const [noteKey, setNoteKey] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const d = doc.data;
  const { setData } = doc;
  const processing = d?.status === "processing";

  useEffect(() => {
    if (!processing) return;
    const t = setInterval(() => {
      api<FullDoc>(`/library/docs/${id}?full=1`).then(setData).catch(() => undefined);
    }, 2500);
    return () => clearInterval(t);
  }, [processing, id, setData]);

  function jump(start: number, end: number) {
    setFocus((f) => ({ start, end, key: (f?.key ?? 0) + 1 }));
    setTab(0);
  }

  async function remove() {
    try {
      await api(`/library/docs/${id}`, { method: "DELETE" });
      router.push("/library");
    } catch (e) {
      setErr(e as ApiError);
      setConfirm(false);
    }
  }

  async function retry() {
    setErr(null);
    try {
      await api(`/library/docs/${id}/retry`, { method: "POST" });
      void doc.reload();
    } catch (e) {
      setErr(e as ApiError);
    }
  }

  if (doc.loading && !d) return <LoadingBlock rows={4} />;
  if (doc.error) return <ErrorRetry error={doc.error} onRetry={doc.reload} />;
  if (!d) return null;
  const pct = d.progress.total ? (d.progress.done / d.progress.total) * 100 : 0;

  return (
    <>
      <title>{`${d.title} · Library`}</title>
      <Button component={Link} href="/library" startIcon={<ArrowBackRounded />} sx={{ ml: -1, mb: 1, color: "text.secondary", minHeight: 44 }}>
        Library
      </Button>
      <Stack component={motion.header} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "flex-end" }, mb: 2.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Eyebrow>
            {KIND_LABEL[d.kind]} · {d.pages ? `${d.pages} pages · ` : ""}
            {d.words.toLocaleString("en-IN")} words · {readMinutes(d.words)} min read
          </Eyebrow>
          <Typography variant="h2" component="h1" sx={{ mt: 0.75, overflowWrap: "anywhere", fontSize: { xs: 30, md: 44 } }}>
            {d.title}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: "center" }}>
          <Button component={Link} href={`/classroom?doc=${d.id}`} variant="contained" startIcon={<SchoolOutlined />} sx={{ minHeight: 44 }}>
            Make a class from this
          </Button>
          <IconButton onClick={() => setConfirm(true)} aria-label="Delete document" sx={{ border: 1, borderColor: "divider", width: 44, height: 44 }}>
            <DeleteOutline />
          </IconButton>
        </Stack>
      </Stack>

      {processing && (
        <Box sx={{ mb: 2.5, p: 2, borderRadius: "16px", bgcolor: "surfaceContainer" }} role="status">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Preparing this document for questions{d.progress.total ? ` · ${d.progress.done} of ${d.progress.total} passages` : "…"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            You can start reading now. Ask and Chapter open when it is ready.
          </Typography>
          <LinearProgress variant={d.progress.total ? "determinate" : "indeterminate"} value={pct} sx={{ mt: 1, height: 6, borderRadius: 4 }} />
        </Box>
      )}
      {d.status === "failed" && (
        <Box sx={{ mb: 2.5 }}>
          <ErrorRetry error={d.error ?? "This document is not ready for questions."} onRetry={retry} />
        </Box>
      )}
      {d.truncated && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          This document was very long, so only the first part was kept.
        </Typography>
      )}
      {err && (
        <Box sx={{ mb: 2 }}>
          <ErrorRetry error={err} />
        </Box>
      )}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons={false} allowScrollButtonsMobile sx={{ mb: { xs: 2.5, md: 3.5 }, borderBottom: 1, borderColor: "divider", "& .MuiTab-root": { minHeight: 48, fontSize: 15 } }} aria-label="Document views">
        {TABS.map((t, i) => (
          <Tab key={t} label={t} id={`doc-tab-${i}`} aria-controls={`doc-panel-${i}`} />
        ))}
      </Tabs>

      {/* Panels stay mounted so a streaming answer or chapter keeps going while you read. */}
      <Box role="tabpanel" id="doc-panel-0" aria-labelledby="doc-tab-0" hidden={tab !== 0}>
        <Reader docId={d.id} text={d.text} focus={focus} kannada={d.supportLanguage === "kn"} active={tab === 0} onSaved={() => setNoteKey((k) => k + 1)} />
      </Box>
      <Box role="tabpanel" id="doc-panel-1" aria-labelledby="doc-tab-1" hidden={tab !== 1}>
        <AskPanel docId={d.id} ready={d.status === "ready"} kannadaAvailable={d.supportLanguage === "kn"} onJump={(s: Source) => jump(s.start, s.end)} />
      </Box>
      <Box role="tabpanel" id="doc-panel-2" aria-labelledby="doc-tab-2" hidden={tab !== 2}>
        <ChapterPanel docId={d.id} initial={d.blocks} ready={d.status === "ready"} />
      </Box>
      <Box role="tabpanel" id="doc-panel-3" aria-labelledby="doc-tab-3" hidden={tab !== 3}>
        <NotesPanel docId={d.id} refreshKey={noteKey} onOpen={(n: Note) => n.offset != null && jump(n.offset, n.offset + Math.max(1, n.quote.length))} />
      </Box>

      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Delete this document?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">“{d.title}”, its study chapter and the notes saved from it will be removed. This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Keep it</Button>
          <Button color="error" variant="contained" onClick={remove}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
