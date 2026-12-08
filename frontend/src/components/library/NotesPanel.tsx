"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { AnimatePresence, motion } from "motion/react";
import { EmptyState, ErrorRetry, LoadingBlock, Panel } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import { fmtDate, type Note } from "./types";

/**
 * Learning notebook. Inside a document (`docId`) it lists that document's notes and quotes jump to the reader;
 * on its own it lists every note, each linking back to its document.
 */
export default function NotesPanel({ docId, refreshKey = 0, onOpen }: { docId?: string; refreshKey?: number; onOpen?: (n: Note) => void }) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<ApiError | null>(null);
  const params = new URLSearchParams();
  if (docId) params.set("docId", docId);
  if (query) params.set("q", query);
  const notes = useApi<{ items: Note[] }>(`/library/notes?${params}`);
  const { reload } = notes;

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (refreshKey) void reload();
  }, [refreshKey, reload]);

  async function add() {
    setErr(null);
    try {
      await api("/library/notes", { method: "POST", json: { docId, text: draft } });
      setDraft("");
      void reload();
    } catch (e) {
      setErr(e as ApiError);
    }
  }
  async function remove(id: string) {
    notes.setData((d) => (d ? { items: d.items.filter((n) => n.id !== id) } : d));
    await api(`/library/notes/${id}`, { method: "DELETE" }).catch(() => reload());
  }

  const items = notes.data?.items ?? [];
  return (
    <Stack spacing={2.5} sx={{ maxWidth: 820, mx: docId ? "auto" : 0 }}>
      <Panel pad={2.5}>
        <Stack spacing={1.25}>
          <TextField
            multiline
            minRows={2}
            maxRows={8}
            label={docId ? "Write a note about this document" : "Write a note"}
            placeholder="A new word, a question for class, an idea for your essay…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 4000 } }}
          />
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}>
            <Typography variant="caption" color="text.disabled">
              Tip: select text in the reader and tap “Save to notebook”.
            </Typography>
            <Button variant="contained" disabled={!draft.trim()} onClick={add} sx={{ minHeight: 44, flexShrink: 0 }}>
              Save note
            </Button>
          </Stack>
          {err && <ErrorRetry error={err} />}
        </Stack>
      </Panel>

      <TextField
        placeholder="Search notes"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> }, htmlInput: { "aria-label": "Search notes" } }}
      />

      {notes.loading && !notes.data && <LoadingBlock rows={2} />}
      {notes.error && <ErrorRetry error={notes.error} onRetry={reload} />}
      {notes.data && items.length === 0 && (
        <EmptyState title={query ? "No notes match" : "No notes yet"} text={query ? "Try another word." : "Notes you write or passages you save while reading will appear here."} />
      )}
      <Stack spacing={1.5}>
        <AnimatePresence initial={false}>
          {items.map((n) => (
            <Box key={n.id} component={motion.div} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
              <Panel pad={2.25} sx={{ bgcolor: "paperRaised" }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {n.quote && (
                      <Box
                        component={onOpen ? "button" : "div"}
                        onClick={onOpen ? () => onOpen(n) : undefined}
                        sx={{ all: onOpen ? "unset" : undefined, cursor: onOpen ? "pointer" : undefined, display: "block", borderLeft: 3, borderColor: "primary.main", pl: 1.5, mb: n.text ? 1.25 : 0, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" } }}
                        aria-label={onOpen ? "Show this passage in the reader" : undefined}
                      >
                        <Typography className="serif" sx={{ fontSize: 18, lineHeight: 1.4, overflowWrap: "anywhere" }}>
                          “{n.quote}”
                        </Typography>
                      </Box>
                    )}
                    {n.text && <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.6 }}>{n.text}</Typography>}
                    <Stack direction="row" spacing={1} sx={{ mt: 1.25, alignItems: "center", flexWrap: "wrap" }} useFlexGap>
                      <Typography variant="caption" color="text.disabled">
                        {fmtDate(n.createdAt)}
                      </Typography>
                      {!docId && n.docId && (
                        <Typography component={Link} href={`/library/${n.docId}${n.offset != null ? `?at=${n.offset}&len=${n.quote.length}` : ""}`} variant="caption" sx={{ color: "primary.main", fontWeight: 700, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
                          From “{n.docTitle}” →
                        </Typography>
                      )}
                      {docId && n.quote && onOpen && (
                        <Typography component="button" onClick={() => onOpen(n)} variant="caption" sx={{ all: "unset", cursor: "pointer", color: "primary.main", fontWeight: 700, fontSize: 12 }}>
                          Show in text →
                        </Typography>
                      )}
                    </Stack>
                  </Box>
                  <IconButton onClick={() => remove(n.id)} aria-label="Delete note">
                    <DeleteOutline />
                  </IconButton>
                </Stack>
              </Panel>
            </Box>
          ))}
        </AnimatePresence>
      </Stack>
    </Stack>
  );
}
