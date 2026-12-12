"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import AddDocument, { type AddMode } from "@/components/library/AddDocument";
import DocCard from "@/components/library/DocCard";
import { SAMPLE_ARTICLE } from "@/components/library/sample";
import type { LibDoc } from "@/components/library/types";
import { Divider, ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { api, ApiError, useApi } from "@/lib/client";

type List = { items: LibDoc[]; supportLanguage: "kn" | "en" };

const IDEAS: { label: string; hint: string; sample?: boolean }[] = [
  { label: "Try a sample article", hint: "A short placement-season article, ready to study", sample: true },
  { label: "Paste a news article", hint: "From The Hindu, Deccan Herald or any site" },
  { label: "Paste a syllabus chapter", hint: "Your English or subject textbook" },
  { label: "Paste placement notes", hint: "HR questions, company profiles, GD topics" },
];

export default function Page() {
  const list = useApi<List>("/library/docs");
  const [mode, setMode] = useState<AddMode>("file");
  const [draft, setDraft] = useState({ title: "", text: "" });
  const [error, setError] = useState<ApiError | null>(null);
  const docs = list.data?.items ?? [];
  const preparing = docs.some((d) => d.status === "processing");
  const { setData } = list;

  // Poll quietly while a document is being prepared (chunking + local embeddings).
  useEffect(() => {
    if (!preparing) return;
    const t = setInterval(() => {
      api<List>("/library/docs").then(setData).catch(() => undefined);
    }, 2500);
    return () => clearInterval(t);
  }, [preparing, setData]);

  function added(d: LibDoc) {
    setData((cur) => (cur ? { ...cur, items: [d, ...cur.items] } : { items: [d], supportLanguage: "kn" }));
  }

  async function retry(id: string) {
    setError(null);
    try {
      await api(`/library/docs/${id}/retry`, { method: "POST" });
      setData(await api<List>("/library/docs"));
    } catch (e) {
      setError(e as ApiError);
    }
  }

  function idea(i: (typeof IDEAS)[number]) {
    setMode("paste");
    if (i.sample) setDraft(SAMPLE_ARTICLE);
    document.getElementById("add-doc")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const empty = !list.loading && !list.error && docs.length === 0;

  return (
    <>
      <title>Library · Kalika Loka</title>
      <PageHeader art={<SectionArt name="library" />}
        eyebrow="Library"
        title="Your own study"
        accent="shelf"
        subtitle="Add what you already have to read. Read it with a helper beside you, ask questions with sources, and turn it into a study chapter."
        action={
          <Button component={Link} href="/library/notebook" variant="outlined" startIcon={<EditNoteOutlined />} sx={{ minHeight: 44 }}>
            Notebook
          </Button>
        }
      />
      {error && (
        <Box sx={{ mb: 2 }}>
          <ErrorRetry error={error} />
        </Box>
      )}
      {list.error && <ErrorRetry error={list.error} onRetry={list.reload} />}

      <Grid container spacing={{ xs: 2.5, md: 3 }}>
        <Grid size={{ xs: 12, md: empty ? 6 : 8 }} sx={{ order: 1 }}>
          {list.loading && <LoadingBlock rows={3} />}
          {empty && (
            <Panel sx={{ height: "100%", bgcolor: "paperRaised" }}>
              <Eyebrow>An empty shelf</Eyebrow>
              <Typography variant="h3" component="h2" sx={{ mt: 1, maxWidth: 460 }}>
                Start with one thing you <em>need to read</em>
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 480 }}>
                Short is best. A 2-page article becomes a summary, key words, a quiz and questions to talk about.
              </Typography>
              <Stack spacing={1} sx={{ mt: 3 }}>
                {IDEAS.map((i, n) => (
                  <Button
                    key={i.label}
                    onClick={() => idea(i)}
                    variant={i.sample ? "contained" : "text"}
                    color={i.sample ? "primary" : "inherit"}
                    sx={{ justifyContent: "flex-start", textAlign: "left", py: 1.25, px: 2, minHeight: 52, borderRadius: "14px", border: i.sample ? 0 : 1, borderColor: "divider" }}
                  >
                    <Box sx={{ display: "flex", gap: 1.5, alignItems: "baseline", minWidth: 0 }}>
                      <Typography className="serif" sx={{ fontSize: 20, opacity: 0.7 }}>
                        {String(n + 1).padStart(2, "0")}
                      </Typography>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{i.label}</Typography>
                        <Typography variant="caption" sx={{ opacity: 0.75, display: "block" }}>
                          {i.hint}
                        </Typography>
                      </Box>
                    </Box>
                  </Button>
                ))}
              </Stack>
            </Panel>
          )}
          {docs.length > 0 && (
            <>
              <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", mb: 2 }}>
                <Typography variant="h5" component="h2" sx={{ fontWeight: 750 }}>
                  On your shelf
                </Typography>
                <Typography className="serif" color="text.secondary" sx={{ fontSize: 17 }}>
                  {docs.length} document{docs.length === 1 ? "" : "s"}
                </Typography>
              </Stack>
              <Grid container spacing={2}>
                {docs.map((d, i) => (
                  <Grid key={d.id} size={{ xs: 12, sm: 6 }}>
                    <DocCard doc={d} index={i} onRetry={retry} />
                  </Grid>
                ))}
              </Grid>
            </>
          )}
        </Grid>
        <Grid size={{ xs: 12, md: empty ? 6 : 4 }} sx={{ order: 2 }} id="add-doc">
          <Box sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
            <AddDocument onAdded={added} mode={mode} setMode={setMode} draft={draft} setDraft={setDraft} />
          </Box>
        </Grid>
      </Grid>
      {docs.length > 0 && (
        <>
          <Divider label="how it works" />
          <Grid container spacing={2}>
            {[
              ["Read", "Select any passage to have it explained, simplified, put in Kannada or turned into a question."],
              ["Ask", "Questions are answered only from your document, with numbered sources you can open."],
              ["Chapter", "A summary, key words for your flashcards, a short quiz and discussion questions."],
            ].map(([t, d], i) => (
              <Grid key={t} size={{ xs: 12, md: 4 }}>
                <Stack direction="row" spacing={1.5}>
                  <Typography className="serif" sx={{ fontSize: 28, color: "primary.main", lineHeight: 1 }}>
                    {i + 1}
                  </Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{t}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {d}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </>
  );
}
