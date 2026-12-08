"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import ListenButton from "@/components/ListenButton";
import { EmptyState, ErrorRetry, Eyebrow, LoadingBlock, Panel } from "@/components/ui";
import { api, ApiError, label, useApi } from "@/lib/client";

type Phrase = { id: string; text: string; meaning: string; kannada: string; category: string; example: string };
type Suggestion = Omit<Phrase, "id" | "example">;
type Data = { items: Phrase[]; suggestions: Suggestion[] };
const CATEGORIES = ["college", "interview", "email", "daily", "general"];
const blank = { text: "", meaning: "", kannada: "", category: "college" };

/** Save useful whole phrases, grouped by where you use them. */
export default function Phrasebook({ onChange }: { onChange?: () => void }) {
  const d = useApi<Data>("/vocabulary/phrases");
  const [draft, setDraft] = useState(blank);
  const [filter, setFilter] = useState<string>("all");
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(p: Suggestion) {
    setBusy(true);
    setError(null);
    try {
      await api("/vocabulary/phrases", { method: "POST", json: p });
      setDraft(blank);
      await d.reload();
      onChange?.();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    await api(`/vocabulary/phrases/${id}`, { method: "DELETE" }).catch(() => null);
    await d.reload();
    onChange?.();
  }

  const items = d.data?.items ?? [];
  const cats = Array.from(new Set(items.map((p) => p.category)));
  const shown = filter === "all" ? items : items.filter((p) => p.category === filter);

  return (
    <Grid container spacing={{ xs: 3, md: 4 }}>
      <Grid size={{ xs: 12, md: 5 }} sx={{ order: { xs: items.length ? 2 : 1, md: 1 } }}>
        <Stack spacing={3}>
          <Panel pad={2.75}>
            <Eyebrow>Add a phrase</Eyebrow>
            <Stack spacing={1.75} sx={{ mt: 1.5 }}>
              <TextField label="Phrase" placeholder="Could you please explain that again?" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} slotProps={{ htmlInput: { maxLength: 160 } }} />
              <TextField label="When to use it" value={draft.meaning} onChange={(e) => setDraft({ ...draft, meaning: e.target.value })} slotProps={{ htmlInput: { maxLength: 300 } }} />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.75}>
                <TextField label="Kannada (optional)" value={draft.kannada} onChange={(e) => setDraft({ ...draft, kannada: e.target.value })} slotProps={{ htmlInput: { lang: "kn", maxLength: 200 } }} />
                <TextField select label="Where" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} sx={{ minWidth: { sm: 150 } }}>
                  {CATEGORIES.map((c) => (
                    <MenuItem key={c} value={c}>
                      {label(c)}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              {error && <ErrorRetry error={error} />}
              <Button variant="contained" startIcon={<AddRounded />} disabled={busy || draft.text.trim().length < 2} onClick={() => add(draft)} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                Save phrase
              </Button>
            </Stack>
          </Panel>
          {!!d.data?.suggestions.length && (
            <Box>
              <Eyebrow color="text.secondary">Useful to start with</Eyebrow>
              <Stack sx={{ mt: 1 }}>
                {d.data.suggestions.map((s) => (
                  <Stack key={s.text} direction="row" sx={{ alignItems: "center", gap: 1, py: 1.25, borderTop: "1px solid", borderColor: "divider" }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 650 }}>{s.text}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {s.meaning}
                      </Typography>
                    </Box>
                    <IconButton onClick={() => add(s)} disabled={busy} aria-label={`Save “${s.text}”`}>
                      <AddRounded />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, md: 7 }} sx={{ order: { xs: items.length ? 1 : 2, md: 2 } }}>
        {d.loading && !d.data && <LoadingBlock />}
        {d.error && <ErrorRetry error={d.error} onRetry={d.reload} />}
        {d.data && items.length === 0 && <EmptyState title="Your phrasebook is empty." text="Save whole phrases you want to say naturally: in class, in emails, in interviews." />}
        {items.length > 0 && (
          <>
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", mb: 2 }} role="radiogroup" aria-label="Filter phrases">
              {["all", ...cats].map((c) => (
                <Chip key={c} label={`${label(c)}${c === "all" ? ` · ${items.length}` : ""}`} onClick={() => setFilter(c)} color={filter === c ? "primary" : "default"} variant={filter === c ? "filled" : "outlined"} role="radio" aria-checked={filter === c} sx={{ minHeight: 36 }} />
              ))}
            </Stack>
            <Stack spacing={1.25}>
              <AnimatePresence initial={false}>
                {shown.map((p) => (
                  <Box key={p.id} component={motion.div} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}>
                    <Panel pad={2.25}>
                      <Stack direction="row" sx={{ gap: 1, alignItems: "flex-start" }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography className="serif" sx={{ fontSize: { xs: 21, md: 23 }, lineHeight: 1.25, overflowWrap: "anywhere" }}>
                            “{p.text}”
                          </Typography>
                          {p.meaning && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                              {p.meaning}
                            </Typography>
                          )}
                          {p.kannada && (
                            <Typography className="kn" lang="kn" variant="body2" sx={{ mt: 0.5, color: "primary.main" }}>
                              {p.kannada}
                            </Typography>
                          )}
                          <Typography variant="overline" color="text.disabled" sx={{ display: "block", mt: 0.5 }}>
                            {p.category}
                          </Typography>
                        </Box>
                        <ListenButton text={p.text} compact label={`Listen: ${p.text}`} />
                        <IconButton onClick={() => remove(p.id)} aria-label={`Delete “${p.text}”`}>
                          <DeleteOutline />
                        </IconButton>
                      </Stack>
                    </Panel>
                  </Box>
                ))}
              </AnimatePresence>
            </Stack>
          </>
        )}
      </Grid>
    </Grid>
  );
}
