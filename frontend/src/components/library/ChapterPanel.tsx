"use client";
import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckRounded from "@mui/icons-material/CheckRounded";
import { motion } from "motion/react";
import ListenButton from "@/components/ListenButton";
import { Confetti } from "@/components/motion";
import { ErrorRetry, Eyebrow, Panel, Tag, Thinking } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { useStream } from "@/lib/stream";
import type { BlockName, Blocks, Discuss, Quiz, Summary, VocabWord } from "./types";

const ORDER: BlockName[] = ["summary", "vocab", "quiz", "discuss"];
const META: Record<BlockName, { n: string; title: string; accent: string; wait: string }> = {
  summary: { n: "01", title: "In plain", accent: "English", wait: "Writing a summary" },
  vocab: { n: "02", title: "Key", accent: "words", wait: "Choosing useful words" },
  quiz: { n: "03", title: "Check your", accent: "understanding", wait: "Writing quiz questions" },
  discuss: { n: "04", title: "Talk", accent: "about it", wait: "Thinking of discussion questions" },
};

function BlockShell({ name, children, live }: { name: BlockName; children: React.ReactNode; live?: boolean }) {
  const m = META[name];
  return (
    <Box component={motion.section} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} aria-busy={live || undefined}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "baseline", mb: 1.5 }}>
        <Typography className="serif" sx={{ fontSize: { xs: 30, md: 38 }, color: "primary.main", lineHeight: 1 }}>
          {m.n}
        </Typography>
        <Typography variant="h4" component="h3">
          {m.title} <em>{m.accent}</em>
        </Typography>
      </Stack>
      {children}
    </Box>
  );
}

function SummaryView({ d }: { d: Partial<Summary> }) {
  return (
    <Panel sx={{ bgcolor: "paperRaised" }}>
      {d.summary && (
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
          <Typography sx={{ fontSize: 17.5, lineHeight: 1.75, flex: 1 }}>{d.summary}</Typography>
          <ListenButton text={d.summary} compact label="Listen to the summary" />
        </Stack>
      )}
      {!!d.key_points?.length && (
        <Stack component="ul" spacing={1} sx={{ mt: 2, pl: 0, listStyle: "none" }}>
          {d.key_points.map((p, i) => (
            <Stack component="li" key={i} direction="row" spacing={1.25}>
              <Box sx={{ width: 6, height: 6, borderRadius: 4, bgcolor: "primary.main", mt: "10px", flexShrink: 0 }} />
              <Typography color="text.secondary">{p}</Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

function VocabView({ words, done }: { words: Partial<VocabWord>[]; done: boolean }) {
  const [saved, setSaved] = useState<Record<string, "ok" | "exists">>({});
  const [err, setErr] = useState<ApiError | null>(null);
  async function add(w: Partial<VocabWord>) {
    if (!w.word) return;
    try {
      await api("/vocabulary", { method: "POST", json: { word: w.word, meaning: w.meaning ?? "", kannada: w.kannada ?? "", example: w.example ?? "" } });
      setSaved((s) => ({ ...s, [w.word!]: "ok" }));
    } catch (e) {
      if ((e as ApiError).status === 409) setSaved((s) => ({ ...s, [w.word!]: "exists" }));
      else setErr(e as ApiError);
    }
  }
  const unsaved = words.filter((w) => w.word && !saved[w.word]);
  return (
    <>
      <Grid container spacing={1.5}>
        {words.map((w, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6 }}>
            <Box component={motion.div} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} sx={{ height: "100%", p: 2, borderRadius: "18px", border: 1, borderColor: "divider", bgcolor: "paperRaised" }}>
              <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
                <Typography sx={{ fontWeight: 800, fontSize: 19, letterSpacing: "-0.02em", flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{w.word}</Typography>
                {w.word && <ListenButton text={w.word} compact label={`Listen: ${w.word}`} />}
              </Stack>
              {w.meaning && <Typography sx={{ mt: 0.25 }}>{w.meaning}</Typography>}
              {w.kannada && (
                <Typography className="kn" lang="kn" color="text.secondary" sx={{ mt: 0.25 }}>
                  {w.kannada}
                </Typography>
              )}
              {w.example && (
                <Typography className="serif" color="text.secondary" sx={{ mt: 0.75, fontSize: 16 }}>
                  “{w.example}”
                </Typography>
              )}
              {done && w.word && (
                <Button size="small" variant={saved[w.word] ? "text" : "tonal"} disabled={!!saved[w.word]} startIcon={saved[w.word] ? <CheckRounded /> : undefined} onClick={() => add(w)} sx={{ mt: 1.25, minHeight: 40 }}>
                  {saved[w.word] === "ok" ? "In your flashcards" : saved[w.word] === "exists" ? "Already saved" : "Add to my flashcards"}
                </Button>
              )}
            </Box>
          </Grid>
        ))}
      </Grid>
      {done && unsaved.length > 1 && (
        <Button variant="outlined" sx={{ mt: 1.5, minHeight: 44 }} onClick={async () => { for (const w of unsaved) await add(w); }}>
          Add all {unsaved.length} to my flashcards
        </Button>
      )}
      {err && <Box sx={{ mt: 1 }}><ErrorRetry error={err} /></Box>}
    </>
  );
}

function QuizView({ quiz, done, docId }: { quiz: Partial<Quiz>; done: boolean; docId: string }) {
  const qs = (quiz.questions ?? []).filter((q) => q?.q);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [fire, setFire] = useState(0);
  const score = qs.reduce((n, q, i) => n + (picked[i] === q.answer ? 1 : 0), 0);
  async function check() {
    setChecked(true);
    if (score === qs.length) setFire((f) => f + 1);
    await api(`/library/docs/${docId}/quiz`, { method: "POST", json: { score, total: qs.length } }).catch(() => undefined);
  }
  return (
    <Stack spacing={1.5}>
      <Confetti fire={fire} />
      {qs.map((q, i) => (
        <Panel key={i} sx={{ bgcolor: "paperRaised" }} pad={2.5}>
          <Typography sx={{ fontWeight: 700, mb: 1.25 }}>
            {i + 1}. {q.q}
          </Typography>
          <Stack spacing={0.75} role="radiogroup" aria-label={`Question ${i + 1}`}>
            {(q.options ?? []).map((o, j) => {
              const sel = picked[i] === j;
              const right = checked && j === q.answer;
              const wrong = checked && sel && j !== q.answer;
              return (
                <ButtonBase
                  key={j}
                  role="radio"
                  aria-checked={sel}
                  disabled={!done || checked}
                  onClick={() => setPicked((p) => ({ ...p, [i]: j }))}
                  sx={{
                    justifyContent: "flex-start",
                    textAlign: "left",
                    px: 1.75,
                    py: 1.1,
                    minHeight: 44,
                    borderRadius: "12px",
                    border: 1,
                    borderColor: right ? "sage.main" : wrong ? "error.main" : sel ? "primary.main" : "divider",
                    bgcolor: right ? "sage.soft" : sel ? "primaryContainer.main" : "transparent",
                    color: "text.primary",
                    transition: "background-color 160ms, border-color 160ms",
                  }}
                >
                  <Typography sx={{ fontSize: 15 }}>
                    <b>{"ABCD"[j]}.</b> {o}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Stack>
          {checked && q.why && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
              {picked[i] === q.answer ? "Correct. " : `Answer: ${"ABCD"[q.answer ?? 0]}. `}
              {q.why}
            </Typography>
          )}
        </Panel>
      ))}
      {done && qs.length > 0 && (
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
          {!checked ? (
            <Button variant="contained" disabled={Object.keys(picked).length < qs.length} onClick={check} sx={{ minHeight: 44 }}>
              Check my answers
            </Button>
          ) : (
            <>
              <Typography sx={{ fontWeight: 800, fontSize: 22 }}>
                {score}/{qs.length} <span className="serif" style={{ fontWeight: 400 }}>{score === qs.length ? "— all correct!" : score >= qs.length / 2 ? "— well done" : "— read it once more"}</span>
              </Typography>
              <Button onClick={() => { setPicked({}); setChecked(false); }} sx={{ minHeight: 44 }}>
                Try again
              </Button>
            </>
          )}
        </Stack>
      )}
    </Stack>
  );
}

function DiscussView({ d }: { d: Partial<Discuss> }) {
  return (
    <Panel tone="espresso">
      <Stack spacing={2}>
        {(d.questions ?? []).filter(Boolean).map((q, i) => (
          <Stack key={i} direction="row" spacing={1.5}>
            <Typography className="serif" sx={{ fontSize: 24, color: "#e29358 !important", lineHeight: 1.1 }}>
              {i + 1}
            </Typography>
            <Typography sx={{ fontSize: 17, lineHeight: 1.5 }}>{q}</Typography>
          </Stack>
        ))}
        <Typography variant="body2" sx={{ opacity: 0.7 }}>
          Answer one aloud in Speak, or write a paragraph in Write and get feedback.
        </Typography>
      </Stack>
    </Panel>
  );
}

/** Living Book: a study chapter generated block by block (small LLM calls), cached on the server. */
export default function ChapterPanel({ docId, initial, ready }: { docId: string; initial: Partial<Blocks>; ready: boolean }) {
  const [blocks, setBlocks] = useState<Partial<Blocks>>(initial);
  const [current, setCurrent] = useState<BlockName | null>(null);
  const [failed, setFailed] = useState<BlockName | null>(null);
  const s = useStream<Record<string, unknown>>();
  const running = useRef(false);
  const started = ORDER.some((b) => blocks[b]) || current !== null;

  async function build() {
    if (running.current) return;
    running.current = true;
    setFailed(null);
    const have = { ...blocks };
    for (const b of ORDER) {
      if (have[b]) continue;
      setCurrent(b);
      const data = await s.start(`/library/docs/${docId}/chapter`, { block: b });
      if (!data) {
        setFailed(b);
        break;
      }
      have[b] = data as never;
      setBlocks((x) => ({ ...x, [b]: data }));
    }
    setCurrent(null);
    running.current = false;
  }

  const partial = (s.partial ?? {}) as Record<string, unknown>;
  const view = (b: BlockName, d: unknown, done: boolean) => {
    if (b === "summary") return <SummaryView d={d as Partial<Summary>} />;
    if (b === "vocab") return <VocabView words={((d as { words?: Partial<VocabWord>[] }).words ?? []).filter((w) => w?.word)} done={done} />;
    if (b === "quiz") return <QuizView quiz={d as Partial<Quiz>} done={done} docId={docId} />;
    return <DiscussView d={d as Partial<Discuss>} />;
  };

  if (!started)
    return (
      <Panel tone="accent" sx={{ textAlign: "center", py: { xs: 5, md: 8 } }}>
        <Eyebrow color="inherit">Living book</Eyebrow>
        <Typography variant="h3" component="h2" sx={{ mt: 1 }}>
          Turn this into a <em>study chapter</em>
        </Typography>
        <Typography sx={{ mt: 1.5, maxWidth: 520, mx: "auto", opacity: 0.85 }}>
          A plain-English summary, 6–8 key words for your flashcards, a 4-question quiz and 3 questions to discuss. Each part is written one at a time by the local model and saved, so you only wait once.
        </Typography>
        <Button variant="contained" size="large" onClick={build} disabled={!ready} sx={{ mt: 3, minHeight: 48 }}>
          {ready ? "Make my chapter" : "Preparing document…"}
        </Button>
      </Panel>
    );

  const done = ORDER.filter((b) => blocks[b]).length;
  return (
    <Stack spacing={{ xs: 4, md: 5 }} sx={{ maxWidth: 860, mx: "auto" }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
        {ORDER.map((b) => (
          <Tag key={b} tone={blocks[b] ? "sage" : current === b ? "accent" : "line"}>
            {blocks[b] ? "✓ " : ""}
            {META[b].title} {META[b].accent}
          </Tag>
        ))}
        <Typography variant="caption" color="text.disabled" sx={{ ml: "auto" }}>
          {done}/4 parts
        </Typography>
      </Stack>
      {ORDER.map((b) => {
        if (blocks[b]) return <BlockShell key={b} name={b}>{view(b, blocks[b], true)}</BlockShell>;
        if (current === b)
          return (
            <BlockShell key={b} name={b} live>
              {Object.keys(partial).length ? view(b, partial, false) : <Thinking label={META[b].wait} note="The local model writes about 7 words a second." />}
            </BlockShell>
          );
        return null;
      })}
      {failed && (
        <ErrorRetry error={s.error ?? "This part could not be written."} onRetry={build} />
      )}
      {!current && !failed && done < 4 && (
        <Button variant="contained" onClick={build} sx={{ alignSelf: "flex-start", minHeight: 44 }}>
          Continue the chapter ({4 - done} part{4 - done === 1 ? "" : "s"} left)
        </Button>
      )}
    </Stack>
  );
}
