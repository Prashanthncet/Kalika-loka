"use client";
import Link from "next/link";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import RadioButtonUncheckedOutlined from "@mui/icons-material/RadioButtonUncheckedOutlined";
import ListenButton from "@/components/ListenButton";
import { cheer } from "@/lib/mascot";
import { api, useApi } from "@/lib/client";
import { isNative, NATIVE } from "@/lib/languages";

type Daily = {
  phrase: { phrase: string; meaning: string; example: string; situation: string; done: boolean };
  talk: { scenarioId: string; title: string; description: string; opening: string; done: boolean } | null;
  interview: { id: string; category: string; question: string; tip: string; done: boolean };
};

const Tick = ({ done }: { done: boolean }) => (done ? <CheckCircleOutlined color="success" aria-label="Done" /> : <RadioButtonUncheckedOutlined color="disabled" aria-label="Not done yet" />);

/** "Start English today": three short, concrete tasks. Phrase to say aloud, a short talk, one interview answer. */
export default function DailyEnglish({ language }: { language: string }) {
  const { data, reload } = useApi<Daily>("/learning/daily");
  const [gloss, setGloss] = useState<string | null>(null);
  const [glossBusy, setGlossBusy] = useState(false);
  if (!data) return null;
  const native = isNative(language) ? language : null;
  const done = [data.phrase.done, data.talk?.done ?? false, data.interview.done].filter(Boolean).length;

  async function showGloss() {
    if (!native) return;
    setGlossBusy(true);
    try {
      const r = await api<{ translated: string }>("/translate/english", { method: "POST", json: { text: data!.phrase.phrase, lang: native } });
      setGloss(r.translated);
    } catch {
      setGloss("Could not translate right now.");
    } finally {
      setGlossBusy(false);
    }
  }
  async function said() {
    await api("/learning/daily/phrase", { method: "POST" });
    cheer();
    reload();
  }

  return (
    <Card sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
          <Box>
            <Typography variant="h4" component="h2">Start English today</Typography>
            <Typography variant="body2" color="text.secondary">Three small steps. About 10 minutes.</Typography>
          </Box>
          <Chip label={`${done} of 3 done`} color={done === 3 ? "success" : "default"} />
        </Stack>
        <LinearProgress variant="determinate" value={(done / 3) * 100} aria-label="Today's progress" sx={{ height: 8, borderRadius: 4 }} />

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
          <Tick done={data.phrase.done} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="overline" color="text.secondary">1 · Phrase of the day · {data.phrase.situation}</Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Typography variant="h5" component="p" sx={{ flex: 1, overflowWrap: "anywhere" }}>{data.phrase.phrase}</Typography>
              <ListenButton text={data.phrase.phrase} compact label="Listen to the phrase" />
            </Stack>
            <Typography variant="body2">{data.phrase.meaning}</Typography>
            <Typography variant="body2" color="text.secondary">Example: {data.phrase.example}</Typography>
            {gloss && <Typography variant="body2" lang={native ?? undefined} sx={{ mt: 0.5, fontWeight: 600 }}>{gloss}</Typography>}
            <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1, flexWrap: "wrap" }}>
              {native && !gloss && <Button size="small" variant="outlined" onClick={showGloss} disabled={glossBusy} sx={{ minHeight: 44 }}>{glossBusy ? "Translating…" : `Show in ${NATIVE[native].name}`}</Button>}
              {!data.phrase.done && <Button size="small" variant="tonal" onClick={said} sx={{ minHeight: 44 }}>I said it aloud</Button>}
            </Stack>
          </Box>
        </Stack>

        {data.talk && (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
            <Tick done={data.talk.done} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="overline" color="text.secondary">2 · Today&apos;s talk</Typography>
              <Typography variant="h5" component="p">{data.talk.title}</Typography>
              <Typography variant="body2" color="text.secondary">{data.talk.description}</Typography>
              <Button component={Link} href={`/speak?scenario=${data.talk.scenarioId}`} size="small" variant="tonal" sx={{ mt: 1, minHeight: 44 }}>
                {data.talk.done ? "Talk again" : "Start talking"}
              </Button>
            </Box>
          </Stack>
        )}

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
          <Tick done={data.interview.done} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="overline" color="text.secondary">3 · Interview question · {data.interview.category}</Typography>
            <Typography variant="h5" component="p">{data.interview.question}</Typography>
            <Typography variant="body2" color="text.secondary">Tip: {data.interview.tip}</Typography>
            <Button component={Link} href={`/interview?q=${data.interview.id}`} size="small" variant="tonal" sx={{ mt: 1, minHeight: 44 }}>
              {data.interview.done ? "Practise another answer" : "Practise this answer"}
            </Button>
          </Box>
        </Stack>
      </Stack>
    </Card>
  );
}
