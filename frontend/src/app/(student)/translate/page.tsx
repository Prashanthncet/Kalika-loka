"use client";
import { useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import BookmarkBorderOutlined from "@mui/icons-material/BookmarkBorderOutlined";
import BookmarkOutlined from "@mui/icons-material/BookmarkOutlined";
import CheckRounded from "@mui/icons-material/CheckRounded";
import Correction, { TutorResult, Thumbs } from "@/components/Correction";
import ListenButton from "@/components/ListenButton";
import Recorder from "@/components/Recorder";
import { Empty, ErrorRetry, Eyebrow, PageHeader, Panel, Spinner, Tag, Thinking } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/client";
import { useStream } from "@/lib/stream";

type Result = {
  id: string;
  source: string;
  draft: string | null;
  engine: string;
  natural_english: string;
  professional_english: string;
  literal_meaning: string;
  // Saved older lessons used `kannada`; new ones use `source` / `native` (Kannada or Telugu).
  phrases: { source?: string; kannada?: string; english: string }[];
  vocabulary: { word: string; meaning: string; native?: string; kannada?: string }[];
  grammar_note: string;
  try_prompt: string;
};
type Lang = "kn" | "te";
const NATIVE: Record<Lang, { name: string; native: string; sample: string }> = {
  kn: { name: "Kannada", native: "ಕನ್ನಡ", sample: "Type in Kannada" },
  te: { name: "Telugu", native: "తెలుగు", sample: "Type in Telugu" },
};
const nativeOf = (x: { native?: string; source?: string; kannada?: string }) => x.native ?? x.source ?? x.kannada ?? "";
type History = { items: { id: string; source: string; saved: boolean; result: Result }[] };
type TutorFinal = { degraded: boolean; result: TutorResult };

const caret = { display: "inline-block", width: "2px", height: "0.95em", ml: "3px", verticalAlign: "-0.1em", bgcolor: "#e29358", animation: "kl-caret 1s steps(2) infinite", "@keyframes kl-caret": { "50%": { opacity: 0 } } } as const;

function EnglishToNative({ lang }: { lang: Lang }) {
  const me = useApi<{ audioConsent: boolean }>("/me");
  const [text, setText] = useState("");
  const [out, setOut] = useState<{ translated?: string; kannada?: string; engine: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    setOut(null);
    try {
      setOut(await api("/translate/english", { method: "POST", json: { text, lang } }));
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 760 }}>
      <Panel>
        <Stack spacing={2}>
          <TextField label="Type in English" value={text} onChange={(e) => setText(e.target.value)} multiline minRows={3} maxRows={8} slotProps={{ htmlInput: { maxLength: 500 } }} helperText={`${text.length}/500`} />
          <Recorder audioConsent={me.data?.audioConsent ?? false} label="Speak instead" onTranscript={(t) => setText((x) => (x.trim() ? `${x.trim()} ${t}` : t).slice(0, 500))} />
          <Button variant="contained" size="large" onClick={go} disabled={busy || !text.trim()} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
            Show me in {NATIVE[lang].name}
          </Button>
        </Stack>
      </Panel>
      {busy && <Thinking label="Translating" note="Runs on this computer; this can take a little while." />}
      {error && <ErrorRetry error={error} onRetry={go} />}
      {out && (
        <Panel tone="espresso" pad={3.5}>
          <Eyebrow color="#e29358 !important">{NATIVE[lang].name}</Eyebrow>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1 }}>
            <Typography component="p" lang={lang} className={lang} sx={{ flex: 1, fontSize: { xs: 22, md: 28 }, fontWeight: 650, lineHeight: 1.45, overflowWrap: "anywhere" }}>
              {out.translated ?? out.kannada}
            </Typography>
            <Box sx={{ "& .MuiIconButton-root": { color: "#f4eee4" } }}>
              {lang === "kn" && <ListenButton text={out.translated ?? out.kannada ?? ""} lang="kn" compact label="Listen in Kannada" />}
            </Box>
          </Stack>
          <Typography variant="caption" sx={{ display: "block", mt: 2, color: "#cdbdaa !important" }}>
            Made with: {out.engine}. Machine translation: check important meanings with a teacher.
          </Typography>
        </Panel>
      )}
    </Stack>
  );
}

export default function Page() {
  const [dir, setDir] = useState<"kn" | "en">("kn"); // "kn" = from your language to English
  const [lang, setLang] = useState<Lang>("kn");
  const [text, setText] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [attempt, setAttempt] = useState("");
  const [savedWords, setSavedWords] = useState<string[]>([]);
  const history = useApi<History>("/translate");
  const me = useApi<{ audioConsent: boolean }>("/me");
  const tr = useStream<Result>();
  const fb = useStream<TutorFinal>();

  // While streaming, render whatever fields have arrived; the final object replaces it.
  const view: Partial<Result> | null = res ?? (tr.streaming ? (tr.partial as Partial<Result> | null) : null);
  const live = !res && tr.streaming;
  const fbLive = fb.partial as Partial<TutorResult> | null;

  async function translate(src = text) {
    if (!src.trim() || tr.streaming) return;
    setError(null);
    setRes(null);
    fb.reset();
    setAttempt("");
    setSaved(false);
    setSavedWords([]);
    const r = await tr.start("/translate/stream", { text: src });
    if (r) {
      setRes(r);
      void history.reload();
    }
  }

  async function toggleSave() {
    if (!res) return;
    await api(`/translate/${res.id}`, { method: "PATCH", json: { saved: !saved } });
    setSaved(!saved);
  }

  async function saveWord(w: Result["vocabulary"][number]) {
    try {
      await api("/vocabulary", { method: "POST", json: { word: w.word, meaning: w.meaning, kannada: nativeOf(w), example: res?.natural_english ?? "" } });
    } catch (e) {
      if ((e as ApiError).code !== "exists") return setError(e as ApiError);
    }
    setSavedWords((s) => [...s, w.word]);
  }

  function checkAttempt() {
    if (!attempt.trim()) return;
    void fb.start("/tutor/chat/stream", { mode: "correct", message: attempt });
  }

  const phrases = (view?.phrases ?? []).filter((p) => p && (nativeOf(p) || p.english));
  const vocab = (view?.vocabulary ?? []).filter((w) => w && w.word);

  return (
    <>
      <title>Translate · Akshara Loka</title>
      <PageHeader
        eyebrow="Translate"
        title={dir === "kn" ? "Say it in" : "Check it in"}
        accent={dir === "kn" ? "English." : `${NATIVE[lang].name}.`}
        subtitle={dir === "kn" ? "Speak or type in Kannada or Telugu. Learn how to say it in English, not just what it means." : `Check what an English sentence means in ${NATIVE[lang].name}.`}
      />
      <Stack direction="row" useFlexGap spacing={1.5} sx={{ mb: 3, flexWrap: "wrap" }}>
        <ToggleButtonGroup exclusive value={lang} onChange={(_, v) => v && setLang(v)} aria-label="Your language">
          <ToggleButton value="kn" sx={{ minHeight: 44 }}>ಕನ್ನಡ</ToggleButton>
          <ToggleButton value="te" sx={{ minHeight: 44 }}>తెలుగు</ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup exclusive value={dir} onChange={(_, v) => v && setDir(v)} aria-label="Translation direction">
          <ToggleButton value="kn" sx={{ minHeight: 44 }}>{NATIVE[lang].native} → English</ToggleButton>
          <ToggleButton value="en" sx={{ minHeight: 44 }}>English → {NATIVE[lang].native}</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      {dir === "en" ? (
        <EnglishToNative key={lang} lang={lang} />
      ) : (
        <Grid container spacing={{ xs: 3, lg: 5 }}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Stack spacing={2.5}>
              <Panel>
                <Stack spacing={2}>
                  <TextField
                    label={NATIVE[lang].sample}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    multiline
                    minRows={3}
                    maxRows={8}
                    slotProps={{ htmlInput: { lang, maxLength: 500 } }}
                    helperText={`${text.length}/500`}
                  />
                  <Recorder audioConsent={me.data?.audioConsent ?? false} label="Speak instead" onTranscript={(t) => setText((x) => (x.trim() ? `${x.trim()} ${t}` : t).slice(0, 500))} />
                  <Button variant="contained" size="large" onClick={() => translate()} disabled={tr.streaming || !text.trim()} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                    Translate and teach me
                  </Button>
                </Stack>
              </Panel>

              {tr.streaming && !view?.natural_english && <Thinking label="Translating and preparing your lesson" note="Runs on this computer: the English appears as it is written." />}
              {tr.error && <ErrorRetry error={tr.error} onRetry={() => translate()} />}
              {error && <ErrorRetry error={error} />}

              {view?.natural_english && (
                <Stack spacing={2.5} component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                  <Panel tone="espresso" pad={3.5}>
                    <Eyebrow color="#e29358 !important">Natural English</Eyebrow>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", mt: 1 }}>
                      <Typography component="p" sx={{ flex: 1, fontSize: { xs: 26, md: 34 }, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
                        {view.natural_english}
                        {live && !view.professional_english && <Box component="span" aria-hidden sx={caret} />}
                      </Typography>
                      {res && (
                        <Box sx={{ "& .MuiIconButton-root": { color: "#f4eee4" } }}>
                          <ListenButton text={res.natural_english} compact label="Listen to natural English" />
                        </Box>
                      )}
                    </Stack>
                    {view.professional_english && (
                      <Box sx={{ mt: 3, pt: 2.5, borderTop: "1px solid rgba(244,238,228,.14)" }}>
                        <Eyebrow color="#cdbdaa !important">Professional English</Eyebrow>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", mt: 0.5 }}>
                          <Typography className="serif" sx={{ flex: 1, fontSize: { xs: 21, md: 24 }, lineHeight: 1.3, overflowWrap: "anywhere" }}>
                            {view.professional_english}
                          </Typography>
                          {res && (
                            <Box sx={{ "& .MuiIconButton-root": { color: "#f4eee4" } }}>
                              <ListenButton text={res.professional_english} compact label="Listen to professional English" />
                            </Box>
                          )}
                        </Stack>
                      </Box>
                    )}
                    {view.literal_meaning && (
                      <Box sx={{ mt: 2.5 }}>
                        <Eyebrow color="#cdbdaa !important">Literal meaning</Eyebrow>
                        <Typography sx={{ mt: 0.5, color: "#e9dfd2 !important" }}>{view.literal_meaning}</Typography>
                      </Box>
                    )}
                  </Panel>

                  {res && (
                    <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                        <Button startIcon={saved ? <BookmarkOutlined /> : <BookmarkBorderOutlined />} onClick={toggleSave} variant="tonal">
                          {saved ? "Saved" : "Save phrase"}
                        </Button>
                        <Typography variant="caption" color="text.disabled">
                          Made with: {res.engine}
                        </Typography>
                      </Stack>
                      <Thumbs kind="translate" refId={res.id} />
                    </Stack>
                  )}

                  {phrases.length > 0 && (
                    <Panel>
                      <Eyebrow>Phrase by phrase</Eyebrow>
                      <Box sx={{ mt: 1.5, borderTop: 1, borderColor: "text.primary" }}>
                        {phrases.map((p, i) => (
                          <Stack key={i} direction={{ xs: "column", sm: "row" }} spacing={{ xs: 0.25, sm: 2 }} sx={{ py: 1.25, borderBottom: 1, borderColor: "divider" }}>
                            <Typography lang={lang} className={lang} sx={{ flex: 1, color: "text.secondary", overflowWrap: "anywhere" }}>
                              {nativeOf(p)}
                            </Typography>
                            <Typography sx={{ flex: 1, fontWeight: 600 }}>{p.english}</Typography>
                          </Stack>
                        ))}
                      </Box>
                    </Panel>
                  )}

                  {vocab.length > 0 && (
                    <Panel>
                      <Eyebrow>Key words</Eyebrow>
                      <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
                        {vocab.map((w) => (
                          <Grid key={w.word} size={{ xs: 12, sm: 6 }}>
                            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between", p: 1.5, borderRadius: "14px", bgcolor: "surfaceContainer", height: "100%" }}>
                              <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontWeight: 750, letterSpacing: "-0.01em" }}>{w.word}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {w.meaning}{" "}
                                  {nativeOf(w) && (
                                    <span lang={lang} className={lang}>
                                      · {nativeOf(w)}
                                    </span>
                                  )}
                                </Typography>
                              </Box>
                              {res && (
                                <Button size="small" variant="outlined" disabled={savedWords.includes(w.word)} onClick={() => saveWord(w)} startIcon={savedWords.includes(w.word) ? <CheckRounded /> : <AddRounded />} sx={{ flexShrink: 0 }}>
                                  {savedWords.includes(w.word) ? "Saved" : "Save"}
                                </Button>
                              )}
                            </Stack>
                          </Grid>
                        ))}
                      </Grid>
                    </Panel>
                  )}

                  {view.grammar_note && (
                    <Panel sx={{ bgcolor: "sage.soft", borderColor: "transparent" }}>
                      <Eyebrow color="sage.main">Grammar note</Eyebrow>
                      <Typography sx={{ mt: 0.75 }}>{view.grammar_note}</Typography>
                    </Panel>
                  )}

                  {res && (
                    <Panel>
                      <Stack spacing={1.75}>
                        <Box>
                          <Eyebrow>Your turn</Eyebrow>
                          <Typography variant="h4" component="h2" sx={{ mt: 0.5 }}>
                            Now try in <em className="serif" style={{ color: "var(--mui-palette-primary-main)" }}>English</em>
                          </Typography>
                          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                            {res.try_prompt}
                          </Typography>
                        </Box>
                        <TextField label="Your English sentence" value={attempt} onChange={(e) => setAttempt(e.target.value)} multiline maxRows={4} />
                        <Button variant="contained" onClick={checkAttempt} disabled={fb.streaming || !attempt.trim()} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
                          Check my sentence
                        </Button>
                        {fb.streaming && (fbLive?.reply ? <Typography color="text.secondary">{fbLive.reply}</Typography> : <Thinking label="Checking" />)}
                        {fb.error && <ErrorRetry error={fb.error} onRetry={checkAttempt} />}
                        {fb.data && <Correction r={fb.data.result} degraded={fb.data.degraded} />}
                      </Stack>
                    </Panel>
                  )}
                </Stack>
              )}
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Panel pad={2.5}>
              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                <Eyebrow color="text.secondary">Your history</Eyebrow>
                {history.data && history.data.items.some((h) => h.saved) && <Tag tone="sage">{history.data.items.filter((h) => h.saved).length} saved</Tag>}
              </Stack>
              {history.loading && !history.data && <Spinner label="Loading" />}
              {history.error && <ErrorRetry error={history.error} onRetry={history.reload} />}
              {history.data?.items.length === 0 && <Empty>Your translations will appear here.</Empty>}
              <Box>
                {history.data?.items.slice(0, 15).map((h) => (
                  <Box
                    key={h.id}
                    component="button"
                    type="button"
                    onClick={() => {
                      tr.reset();
                      fb.reset();
                      setText(h.source);
                      setRes({ ...h.result, id: h.id, source: h.source });
                      setSaved(h.saved);
                    }}
                    sx={{ display: "block", width: "100%", textAlign: "left", font: "inherit", color: "inherit", bgcolor: "transparent", border: 0, borderBottom: 1, borderColor: "divider", py: 1.25, px: 0, cursor: "pointer", minHeight: 44, "&:hover .h-en": { color: "primary.main" } }}
                  >
                    <Typography lang="kn" className="kn" noWrap sx={{ fontSize: 15 }}>
                      {h.saved && <BookmarkOutlined sx={{ fontSize: 14, mr: 0.5, verticalAlign: "-2px", color: "primary.main" }} />}
                      {h.source}
                    </Typography>
                    <Typography className="h-en" variant="body2" color="text.secondary" noWrap sx={{ transition: "color 160ms" }}>
                      {h.result?.natural_english}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Panel>
          </Grid>
        </Grid>
      )}
    </>
  );
}
