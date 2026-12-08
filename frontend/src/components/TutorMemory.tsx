"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import { ErrorRetry, Eyebrow, LoadingBlock, Panel, Title } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";

type Memory = { interests: string[]; goals: string[]; facts: string[]; lastTopic: string; updatedAt: string | null; limits: { interests: number; goals: number; facts: number; itemChars: number } };
type Key = "interests" | "goals" | "facts";
const SECTIONS: { key: Key; title: string; placeholder: string }[] = [
  { key: "interests", title: "Interests", placeholder: "e.g. cricket" },
  { key: "goals", title: "Goals", placeholder: "e.g. clear my campus interview" },
  { key: "facts", title: "About me", placeholder: "e.g. studies BCom in Mysuru" },
];

function AddField({ placeholder, max, onAdd }: { placeholder: string; max: number; onAdd: (v: string) => void }) {
  const [v, setV] = useState("");
  const add = () => {
    if (v.trim()) onAdd(v.trim());
    setV("");
  };
  return (
    <Box component="form" onSubmit={(e) => (e.preventDefault(), add())} sx={{ display: "inline-flex", alignItems: "center", border: 1, borderStyle: "dashed", borderColor: "divider", borderRadius: 100, pl: 1.5, height: 36, minWidth: 0, maxWidth: "100%" }}>
      <InputBase value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} inputProps={{ maxLength: max, "aria-label": placeholder }} sx={{ fontSize: 14, width: { xs: 170, sm: 210 } }} />
      <IconButton type="submit" size="small" aria-label="Add" disabled={!v.trim()} sx={{ width: 34, height: 34 }}>
        <AddRounded fontSize="small" />
      </IconButton>
    </Box>
  );
}

/**
 * "What your tutor remembers": interests, goals and short facts learned from Talk sessions.
 * Learners can remove or add items, or forget everything. Used in prompts via memoryContext() on the backend.
 */
export default function TutorMemory() {
  const mem = useApi<Memory>("/memory");
  const [error, setError] = useState<ApiError | null>(null);
  const [confirm, setConfirm] = useState(false);

  async function save(next: Memory) {
    const prev = mem.data;
    mem.setData(next);
    setError(null);
    try {
      mem.setData(await api<Memory>("/memory", { method: "PUT", json: { interests: next.interests, goals: next.goals, facts: next.facts } }));
    } catch (e) {
      mem.setData(prev);
      setError(e as ApiError);
    }
  }
  async function forget() {
    setConfirm(false);
    try {
      mem.setData(await api<Memory>("/memory", { method: "DELETE" }));
    } catch (e) {
      setError(e as ApiError);
    }
  }

  const m = mem.data;
  const empty = m && !m.interests.length && !m.goals.length && !m.facts.length && !m.lastTopic;

  return (
    <Panel pad={3}>
      <Eyebrow>Tutor memory</Eyebrow>
      <Title variant="h4" component="h2" accent="remembers" sx={{ mt: 0.5 }}>
        What your tutor
      </Title>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 560 }}>
        After each Talk session the tutor notes a few things you mentioned, so the next conversation feels personal. It is stored only in your account. Remove anything you do not want remembered.
      </Typography>
      {mem.loading && !m && (
        <Box sx={{ mt: 2 }}>
          <LoadingBlock rows={1} />
        </Box>
      )}
      {mem.error && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={mem.error} onRetry={mem.reload} />
        </Box>
      )}
      {error && (
        <Box sx={{ mt: 2 }}>
          <ErrorRetry error={error} />
        </Box>
      )}
      {m && (
        <Stack spacing={2.25} sx={{ mt: 2.5 }}>
          {SECTIONS.map((s) => (
            <Box key={s.key}>
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
                {s.title}
              </Typography>
              <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", alignItems: "center" }}>
                {m[s.key].map((v) => (
                  <Chip key={v} label={v} onDelete={() => save({ ...m, [s.key]: m[s.key].filter((x) => x !== v) })} sx={{ maxWidth: "100%", height: 36, borderRadius: 100 }} />
                ))}
                {m[s.key].length < m.limits[s.key] && <AddField placeholder={s.placeholder} max={m.limits.itemChars} onAdd={(v) => save({ ...m, [s.key]: [v, ...m[s.key]] })} />}
              </Stack>
            </Box>
          ))}
          {m.lastTopic && (
            <Typography variant="body2" color="text.secondary">
              Last conversation: <b>{m.lastTopic}</b>
            </Typography>
          )}
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", pt: 1.5, borderTop: 1, borderColor: "divider", flexWrap: "wrap", gap: 1 }}>
            <Typography variant="caption" color="text.disabled">
              {empty ? "Nothing remembered yet." : m.updatedAt ? `Updated ${new Date(m.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : ""}
            </Typography>
            <Button color="error" onClick={() => setConfirm(true)} disabled={!!empty}>
              Forget everything
            </Button>
          </Stack>
        </Stack>
      )}
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Forget everything?</DialogTitle>
        <DialogContent>
          <DialogContentText>The tutor will forget your interests, goals, facts and last topic. Your conversations and mistake book are not affected.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Keep it</Button>
          <Button color="error" variant="contained" onClick={forget}>
            Forget
          </Button>
        </DialogActions>
      </Dialog>
    </Panel>
  );
}
