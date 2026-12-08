"use client";
import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import UploadFileOutlined from "@mui/icons-material/UploadFileOutlined";
import { ErrorRetry, Eyebrow, Panel, Spinner } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import type { LibDoc } from "./types";

const MAX = 10 * 1024 * 1024;
const OK = /\.(pdf|txt|md|markdown)$/i;

export type AddMode = "file" | "paste";

/** Upload panel: a drop zone for PDF/TXT/MD, or paste text with an optional title. */
export default function AddDocument({
  onAdded,
  mode,
  setMode,
  draft,
  setDraft,
}: {
  onAdded: (d: LibDoc) => void;
  mode: AddMode;
  setMode: (m: AddMode) => void;
  draft: { title: string; text: string };
  setDraft: (d: { title: string; text: string }) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (!OK.test(file.name)) return setError("Choose a PDF, TXT or MD file.");
    if (file.size > MAX) return setError("Files must be 10 MB or smaller.");
    const form = new FormData();
    form.append("file", file);
    setBusy(`Reading ${file.name}…`);
    try {
      onAdded(await api<LibDoc>("/library/docs", { method: "POST", form }));
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function paste() {
    setError(null);
    setBusy("Adding your text…");
    try {
      onAdded(await api<LibDoc>("/library/docs", { method: "POST", json: { title: draft.title.trim() || undefined, text: draft.text } }));
      setDraft({ title: "", text: "" });
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(null);
    }
  }

  const words = (draft.text.match(/\S+/g) ?? []).length;

  return (
    <Panel tone="sand" sx={{ height: "100%" }}>
      <Stack spacing={2}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          <Box>
            <Eyebrow>Add to your shelf</Eyebrow>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 750 }}>
              A chapter, an article, <em className="serif">your notes</em>
            </Typography>
          </Box>
          <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, v) => v && setMode(v)} aria-label="How to add">
            <ToggleButton value="file" sx={{ px: 2, minHeight: 40 }}>Upload</ToggleButton>
            <ToggleButton value="paste" sx={{ px: 2, minHeight: 40 }}>Paste</ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        {mode === "file" ? (
          <Box
            role="button"
            tabIndex={0}
            aria-label="Upload a PDF, TXT or MD file"
            onClick={() => !busy && input.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !busy && input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f && !busy) void upload(f);
            }}
            sx={{
              border: "1.5px dashed",
              borderColor: over ? "primary.main" : "divider",
              bgcolor: over ? "primaryContainer.main" : "background.paper",
              borderRadius: "18px",
              py: { xs: 4, md: 5 },
              px: 2,
              textAlign: "center",
              cursor: busy ? "progress" : "pointer",
              transition: "background-color 200ms, border-color 200ms",
              "&:hover, &:focus-visible": { borderColor: "primary.main", outline: "none" },
            }}
          >
            {busy ? (
              <Box sx={{ display: "inline-flex" }}>
                <Spinner label={busy} />
              </Box>
            ) : (
              <>
                <UploadFileOutlined sx={{ fontSize: 34, color: "primary.main" }} />
                <Typography sx={{ fontWeight: 700, mt: 1 }}>Drop a file here or tap to choose</Typography>
                <Typography variant="body2" color="text.secondary">
                  PDF, TXT or MD · up to 10 MB. Scanned PDFs (photos of pages) have no text to read.
                </Typography>
              </>
            )}
            <input ref={input} type="file" hidden accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </Box>
        ) : (
          <Stack spacing={1.5}>
            <TextField label="Title (optional)" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} slotProps={{ htmlInput: { maxLength: 140 } }} />
            <TextField
              label="Paste your text"
              placeholder="A news article, a syllabus chapter, placement notes…"
              multiline
              minRows={6}
              maxRows={14}
              value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              helperText={`${words} words${words && words < 15 ? " · add at least a paragraph" : ""}`}
            />
            <Button variant="contained" disabled={!!busy || words < 15} onClick={paste} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" }, minHeight: 44 }}>
              {busy ?? "Add to library"}
            </Button>
          </Stack>
        )}
        {error && <ErrorRetry error={error} />}
        <Typography variant="caption" color="text.disabled">
          Only you can see your documents. They are split into short passages and indexed so you can ask questions about them.
        </Typography>
      </Stack>
    </Panel>
  );
}
