"use client";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { motion } from "motion/react";
import { CountUp } from "@/components/motion";
import { Eyebrow, Panel, Stat, Tag, Title } from "@/components/ui";
import type { TalkReport } from "./types";

type Partial = { went_well?: string; better_original?: string; better_sentence?: string; practise_next?: string };

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ py: 2.25, borderTop: 1, borderColor: "divider" }}>
      <Eyebrow color="text.secondary" sx={{ mb: 0.75 }}>
        {label}
      </Eyebrow>
      {children}
    </Box>
  );
}

/** End-of-session review. Renders the streaming review fields first, then the measured numbers when done. */
export default function SessionReport({ report, partial, onAgain }: { report: TalkReport | null; partial?: Partial | null; onAgain: () => void }) {
  const wentWell = report?.went_well ?? partial?.went_well ?? "";
  const betterOrig = report?.better?.original ?? partial?.better_original ?? "";
  const better = report?.better?.better ?? partial?.better_sentence ?? "";
  const next = report?.practise_next ?? partial?.practise_next ?? "";
  const fillerList = report ? Object.entries(report.fillerWords).sort((a, b) => b[1] - a[1]) : [];

  return (
    <Panel pad={4} sx={{ maxWidth: 820 }}>
      <Box component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Eyebrow>Session review</Eyebrow>
        <Title variant="h3" component="h2" accent="talked today" sx={{ mt: 0.5, mb: 2.5 }}>
          How you
        </Title>

        {report && (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" }, gap: { xs: 2.5, sm: 3 }, mb: 2.5 }}>
            <Stat value={<CountUp value={report.stats.words} />} label="words spoken" hint={`${report.stats.turns} turn${report.stats.turns === 1 ? "" : "s"}`} />
            <Stat value={report.stats.wpm ? <CountUp value={report.stats.wpm} /> : "—"} label="words / minute" hint={report.stats.wpm ? "estimate from speaking time" : "speak by voice to measure"} />
            <Stat value={<CountUp value={report.stats.fillers} />} label="filler words" hint="browsers often drop um/uh" />
            {(report.stats.contentWords ?? 0) >= 15 ? (
              <Stat value={`${Math.round(report.stats.range * 100)}%`} label="word variety" hint={`${report.stats.unique} different words`} />
            ) : (
              <Stat value={report.stats.unique} label="different words" hint="talk longer to measure variety" />
            )}
          </Box>
        )}

        <Section label="What went well">
          <Typography sx={{ fontSize: 17, lineHeight: 1.6 }}>{wentWell || "…"}</Typography>
        </Section>

        {report && report.corrections.length > 0 && (
          <Section label="Corrections">
            <Stack spacing={1.5}>
              {report.corrections.map((c, i) => (
                <Box key={i}>
                  <Typography sx={{ overflowWrap: "anywhere" }}>
                    <Box component="span" sx={{ textDecoration: "line-through", color: "text.secondary" }}>
                      {c.original}
                    </Box>{" "}
                    → <b>{c.corrected}</b>
                  </Typography>
                  {c.why && (
                    <Typography className="serif" sx={{ color: "text.secondary", fontSize: 16 }}>
                      {c.why}
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </Section>
        )}

        {(better || betterOrig) && (
          <Section label="One sentence, said better">
            {betterOrig && (
              <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                You said: “{betterOrig}”
              </Typography>
            )}
            {better && (
              <Typography className="serif" sx={{ fontSize: { xs: 22, md: 26 }, lineHeight: 1.25, mt: 0.5, color: "primary.main", overflowWrap: "anywhere" }}>
                “{better}”
              </Typography>
            )}
          </Section>
        )}

        {report && (fillerList.length > 0 || report.vocab.newWords.length > 0 || report.vocab.overused.length > 0) && (
          <Section label="Words">
            <Stack spacing={1.25}>
              {fillerList.length > 0 && (
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
                    Fillers
                  </Typography>
                  {fillerList.map(([w, n]) => (
                    <Tag key={w}>
                      {w} × {n}
                    </Tag>
                  ))}
                </Stack>
              )}
              {report.vocab.newWords.length > 0 && (
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
                    New for you
                  </Typography>
                  {report.vocab.newWords.map((w) => (
                    <Tag key={w} tone="sage">
                      {w}
                    </Tag>
                  ))}
                </Stack>
              )}
              {report.vocab.overused.length > 0 && (
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
                    Used a lot
                  </Typography>
                  {report.vocab.overused.map((o) => (
                    <Tag key={o.word} tone="accent">
                      {o.word} × {o.count}
                    </Tag>
                  ))}
                </Stack>
              )}
            </Stack>
          </Section>
        )}

        <Section label="Practise next">
          <Typography sx={{ fontSize: 17, lineHeight: 1.6 }}>{next || "…"}</Typography>
        </Section>

        {report && (
          <Box sx={{ pt: 2.25, borderTop: 1, borderColor: "divider" }}>
            <Typography variant="body2" color="text.secondary">
              {report.savedToMistakeBook > 0 ? `${report.savedToMistakeBook} item${report.savedToMistakeBook > 1 ? "s were" : " was"} (corrections and small slips) saved to your mistake book for review. ` : "Nothing to save to your mistake book this time. "}
              {report.remembered.length > 0 && <>I will remember: {report.remembered.join(", ")} (edit this in Profile).</>}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2.5 }}>
              <Button variant="contained" size="large" onClick={onAgain}>
                Talk again
              </Button>
              {report.savedToMistakeBook > 0 && (
                <Button component={Link} href="/mistakes" variant="tonal" size="large">
                  Open mistake book
                </Button>
              )}
            </Stack>
          </Box>
        )}
      </Box>
    </Panel>
  );
}
