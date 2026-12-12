"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";
import ListenButton from "@/components/ListenButton";
import { Reveal } from "@/components/motion";
import { EmptyState, ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import Phrasebook from "@/components/vocab/Phrasebook";
import ReviewDeck from "@/components/vocab/ReviewDeck";
import { PillTabs } from "@/components/write/Surface";
import { api, ApiError, useApi } from "@/lib/client";

type Word = { id: string; word: string; meaning: string; kannada: string; example: string; mastery?: number };
type Daily = { words: Omit<Word, "id">[] };
type Tab = "review" | "words" | "phrases";

function ExportMenu() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const decks = [
    { deck: "all", title: "Everything", hint: "words and phrases" },
    { deck: "words", title: "Words only", hint: "your saved words" },
    { deck: "phrases", title: "Phrases only", hint: "your phrasebook" },
  ];
  return (
    <>
      <Button variant="outlined" startIcon={<FileDownloadOutlined />} onClick={(e) => setAnchor(e.currentTarget)} aria-haspopup="menu" aria-expanded={!!anchor}>
        Export to Anki
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {decks.map((d) => (
          <MenuItem key={d.deck} component="a" href={`/api/v1/vocabulary/export?deck=${d.deck}`} download onClick={() => setAnchor(null)}>
            <ListItemText primary={d.title} secondary={`${d.hint} · CSV (front, back, tags)`} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function Words({ onChange }: { onChange: () => void }) {
  const mine = useApi<{ items: Word[] }>("/vocabulary");
  const daily = useApi<Daily>("/vocabulary/daily");
  const [draft, setDraft] = useState({ word: "", meaning: "", kannada: "" });
  const [error, setError] = useState<ApiError | null>(null);

  async function add(w: { word: string; meaning: string; kannada: string; example?: string }) {
    setError(null);
    try {
      await api("/vocabulary", { method: "POST", json: w });
      setDraft({ word: "", meaning: "", kannada: "" });
      await Promise.all([mine.reload(), daily.reload()]);
      onChange();
    } catch (e) {
      setError(e as ApiError);
    }
  }
  async function remove(id: string) {
    await api(`/vocabulary/${id}`, { method: "DELETE" });
    void mine.reload();
    onChange();
  }

  return (
    <Stack spacing={4}>
      <Box>
        <Eyebrow>Daily 5</Eyebrow>
        <Typography className="serif" sx={{ fontSize: 22, mb: 2 }}>
          Five new words a day. Save the ones you want to keep.
        </Typography>
        {daily.loading && <LoadingBlock rows={1} />}
        {daily.error && <ErrorRetry error={daily.error} onRetry={daily.reload} />}
        {daily.data?.words.length === 0 && <EmptyState title="You have saved every word in today's bank." />}
        <Grid container spacing={1.5}>
          {daily.data?.words.map((w, i) => (
            <Grid key={w.word} size={{ xs: 12, sm: 6, md: 4 }}>
              <Reveal index={i}>
                <Panel pad={2.25} sx={{ height: "100%" }}>
                  <Stack spacing={0.75} sx={{ height: "100%" }}>
                    <Stack direction="row" sx={{ alignItems: "center" }}>
                      <Typography sx={{ flex: 1, fontWeight: 800, fontSize: 22, letterSpacing: "-0.03em" }}>{w.word}</Typography>
                      <ListenButton text={w.word} compact label={`Listen: ${w.word}`} />
                    </Stack>
                    <Typography>{w.meaning}</Typography>
                    {w.kannada && (
                      <Typography className="kn" lang="kn" color="primary.main">
                        {w.kannada}
                      </Typography>
                    )}
                    <Typography className="serif" color="text.secondary" sx={{ fontSize: 17, flex: 1 }}>
                      “{w.example}”
                    </Typography>
                    <Button variant="tonal" size="small" onClick={() => add(w)} sx={{ alignSelf: "flex-start", mt: 1 }}>
                      Save to my deck
                    </Button>
                  </Stack>
                </Panel>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Box>

      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Panel pad={2.75}>
            <Eyebrow>Add a word</Eyebrow>
            <Stack spacing={1.75} sx={{ mt: 1.5 }}>
              <TextField label="Word" value={draft.word} onChange={(e) => setDraft({ ...draft, word: e.target.value })} />
              <TextField label="Meaning" value={draft.meaning} onChange={(e) => setDraft({ ...draft, meaning: e.target.value })} />
              <TextField label="Kannada (optional)" value={draft.kannada} onChange={(e) => setDraft({ ...draft, kannada: e.target.value })} slotProps={{ htmlInput: { lang: "kn" } }} />
              {error && <ErrorRetry error={error} />}
              <Button variant="contained" disabled={!draft.word.trim()} onClick={() => add(draft)} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                Add to deck
              </Button>
            </Stack>
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Eyebrow>My deck{mine.data ? ` · ${mine.data.items.length}` : ""}</Eyebrow>
          {mine.loading && !mine.data && <LoadingBlock />}
          {mine.error && <ErrorRetry error={mine.error} onRetry={mine.reload} />}
          {mine.data?.items.length === 0 && <Typography color="text.secondary" sx={{ mt: 1 }}>No saved words yet. Try the Daily 5.</Typography>}
          <Stack sx={{ mt: 1 }}>
            {mine.data?.items.map((w) => (
              <Stack key={w.id} direction="row" sx={{ alignItems: "center", gap: 1, py: 1, borderTop: "1px solid", borderColor: "divider" }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }}>{w.word}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                    {w.meaning}{" "}
                    {w.kannada && (
                      <span lang="kn" className="kn">
                        · {w.kannada}
                      </span>
                    )}
                  </Typography>
                </Box>
                <Box aria-label={`Mastery ${w.mastery ?? 0} of 5`} sx={{ display: "flex", gap: 0.4 }}>
                  {[0, 1, 2, 3, 4].map((k) => (
                    <Box key={k} sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: k < (w.mastery ?? 0) ? "sage.main" : "divider" }} />
                  ))}
                </Box>
                <ListenButton text={w.word} compact label={`Listen: ${w.word}`} />
                <IconButton onClick={() => remove(w.id)} aria-label={`Delete ${w.word}`}>
                  <DeleteOutline />
                </IconButton>
              </Stack>
            ))}
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}

export default function Page() {
  const [tab, setTab] = useState<Tab>("review");
  const stats = useApi<{ items: Word[]; dueCount: number }>("/vocabulary");
  const reload = () => void stats.reload();
  const due = stats.data?.dueCount ?? 0;
  return (
    <>
      <title>Flashcards · Kalika Loka</title>
      <PageHeader art={<SectionArt name="vocabulary" />} eyebrow="Flashcards" title="Words that" accent="stay with you" subtitle="Review each card just before you would forget it. Save phrases you want to say naturally. Take your deck to Anki any time." action={<ExportMenu />} />
      <Box sx={{ mb: { xs: 3, md: 4 }, overflowX: "auto", mx: -0.5, px: 0.5, pb: 0.5 }}>
        <PillTabs<Tab>
          label="Flashcard sections"
          value={tab}
          onChange={setTab}
          options={[
            { value: "review", label: due ? `Review · ${due}` : "Review" },
            { value: "words", label: `Words${stats.data ? ` · ${stats.data.items.length}` : ""}` },
            { value: "phrases", label: "Phrasebook" },
          ]}
        />
      </Box>
      <Box role="tabpanel">
        {tab === "review" && <ReviewDeck onChange={reload} />}
        {tab === "words" && <Words onChange={reload} />}
        {tab === "phrases" && <Phrasebook />}
      </Box>
    </>
  );
}
