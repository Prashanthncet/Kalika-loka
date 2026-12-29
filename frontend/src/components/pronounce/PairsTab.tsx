"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import HearingRounded from "@mui/icons-material/HearingRounded";
import MicNoneRounded from "@mui/icons-material/MicNoneRounded";
import Recorder from "@/components/Recorder";
import { Pill } from "@/components/speak/ScenarioGallery";
import { ErrorRetry, Eyebrow, Panel } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { PlayButton } from "./PlayButton";
import type { MinimalPair, PairGroup } from "./types";

type Side = "a" | "b";
const coin = (): Side => (Math.random() < 0.5 ? "a" : "b");
const other = (s: Side): Side => (s === "a" ? "b" : "a");

function WordButton({ word, state, onClick, disabled }: { word: string; state: "idle" | "right" | "wrong" | "answer"; onClick: () => void; disabled: boolean }) {
  const sx = {
    idle: { borderColor: "divider" },
    right: { bgcolor: "sage.soft", borderColor: "sage.main", color: "sage.main" },
    wrong: { borderColor: "primary.main", color: "primary.main" },
    answer: { borderColor: "sage.main", borderStyle: "dashed" },
  }[state];
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      sx={{ flex: 1, minHeight: 88, borderRadius: "22px", border: 2, fontSize: { xs: 26, sm: 32 }, fontWeight: 800, letterSpacing: "-0.03em", transition: "all 160ms", "&:hover": { bgcolor: "surfaceContainer" }, "&.Mui-disabled": { color: "inherit" }, ...sx }}
    >
      {word}
    </ButtonBase>
  );
}

export default function PairsTab({ groups, pairs, audioConsent }: { groups: PairGroup[]; pairs: MinimalPair[]; audioConsent: boolean }) {
  const [group, setGroup] = useState("all");
  const [mode, setMode] = useState<"listen" | "say">("listen");
  const [idx, setIdx] = useState(0);
  const [played, setPlayed] = useState<Side | null>(null); // listen mode: chosen when the learner first presses play
  const [picked, setPicked] = useState<Side | null>(null);
  const [target, setTarget] = useState<Side>("a"); // say mode
  const [heard, setHeard] = useState<{ which: Side | "both" | "neither"; transcript: string } | null>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const [error, setError] = useState<ApiError | null>(null);

  const list = useMemo(() => (group === "all" ? pairs : pairs.filter((p) => p.group === group)), [group, pairs]);
  const pair = list[idx % Math.max(1, list.length)];
  const g = groups.find((x) => x.id === pair?.group);

  function next(i = idx + 1) {
    setIdx(list.length ? i % list.length : 0);
    setPlayed(null);
    setPicked(null);
    setHeard(null);
    setError(null);
    setTarget(coin());
  }

  async function pick(side: Side) {
    if (!played || picked) return;
    setPicked(side);
    setScore((s) => ({ right: s.right + (side === played ? 1 : 0), tried: s.tried + 1 }));
    await api("/pronunciation/pairs/check", { method: "POST", json: { mode: "listen", id: pair.id, played, picked: side } }).catch(() => undefined);
  }

  async function said(transcript: string) {
    setError(null);
    try {
      const r = await api<{ heard: Side | "both" | "neither"; transcript: string }>("/pronunciation/pairs/check", { method: "POST", json: { mode: "say", id: pair.id, heard: transcript } });
      setHeard({ which: r.heard, transcript: r.transcript });
    } catch (e) {
      setError(e as ApiError);
    }
  }

  if (!pair) return null;
  const word = (s: Side) => pair[s];

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 0.5, mx: { xs: -2, sm: 0 }, px: { xs: 2, sm: 0 }, scrollbarWidth: "none", flexWrap: { md: "wrap" } }} role="group" aria-label="Sound pair">
        <Pill active={group === "all"} onClick={() => (setGroup("all"), next(0))}>
          All sounds
        </Pill>
        {groups.map((x) => (
          <Pill key={x.id} active={group === x.id} onClick={() => (setGroup(x.id), next(0))}>
            {x.label}
          </Pill>
        ))}
      </Box>

      <Stack direction="row" spacing={1} role="group" aria-label="Drill mode">
        <Pill active={mode === "listen"} onClick={() => (setMode("listen"), next(idx))}>
          <HearingRounded fontSize="small" /> Listen and pick
        </Pill>
        <Pill active={mode === "say"} onClick={() => (setMode("say"), next(idx))}>
          <MicNoneRounded fontSize="small" /> Say it
        </Pill>
      </Stack>

      <Panel pad={3.5}>
        <Stack spacing={2.5}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Eyebrow>Minimal pair · {g?.label}</Eyebrow>
            {mode === "listen" && score.tried > 0 && (
              <Typography variant="body2" color="text.secondary">
                {score.right} of {score.tried} picked right
              </Typography>
            )}
          </Stack>

          {mode === "listen" ? (
            <>
              <Typography className="serif" sx={{ fontSize: { xs: 21, sm: 24 }, lineHeight: 1.25 }}>
                Play the word, then tap the one you heard.
              </Typography>
              <Box sx={{ display: "flex", justifyContent: "center" }}>
                <PlayButton
                  getText={() => {
                    const s = played ?? coin();
                    if (!played) setPlayed(s);
                    return word(s);
                  }}
                  label={played ? "Play it again" : "Play a word"}
                />
              </Box>
              <Stack direction="row" spacing={1.5}>
                {(["a", "b"] as Side[]).map((s) => (
                  <WordButton key={s} word={word(s)} disabled={!played || !!picked} onClick={() => pick(s)} state={!picked ? "idle" : s === picked ? (s === played ? "right" : "wrong") : s === played ? "answer" : "idle"} />
                ))}
              </Stack>
              {picked && played && (
                <Typography role="status" sx={{ fontWeight: 650 }}>
                  {picked === played ? `Yes, it was “${word(played)}”.` : `It was “${word(played)}”. Play both again and listen for the difference.`}
                </Typography>
              )}
            </>
          ) : (
            <>
              <Box>
                <Typography color="text.secondary">Say this word</Typography>
                <Typography sx={{ fontSize: { xs: 44, sm: 56 }, fontWeight: 850, letterSpacing: "-0.04em", lineHeight: 1.05 }}>{word(target)}</Typography>
                <Typography color="text.secondary">
                  not <b>{word(other(target))}</b>
                </Typography>
              </Box>
              <Stack direction="row" spacing={3} sx={{ alignItems: "center" }}>
                <PlayButton text={word(target)} size={64} label={`Hear “${word(target)}”`} />
                <PlayButton text={word(other(target))} size={52} label={`Hear “${word(other(target))}”`} />
              </Stack>
              <Recorder audioConsent={audioConsent} label="Say the word" onTranscript={said} />
              {error && <ErrorRetry error={error} />}
              {heard && (
                <Box role="status" sx={{ p: 2, borderRadius: "16px", bgcolor: heard.which === target ? "sage.soft" : "surfaceContainer" }}>
                  <Typography sx={{ fontWeight: 700 }}>
                    The browser heard “{heard.transcript || "nothing"}”.
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {heard.which === target
                      ? `That is the word you were aiming for.`
                      : heard.which === other(target)
                        ? `That is the other word in the pair. Try again, using the tip below.`
                        : heard.which === "both"
                          ? "It wrote both words. Say just one word, clearly."
                          : "That is neither word of the pair. Try again a little more slowly."}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                    This shows what the speech recogniser wrote, not a pronunciation score. Recognisers guess from context and can be wrong on single words.
                  </Typography>
                </Box>
              )}
            </>
          )}

          {g && (
            <Box sx={{ borderTop: 1, borderColor: "divider", pt: 2 }}>
              <Typography variant="body2">
                <b>{g.label}:</b> {g.tip}
              </Typography>
              <Typography variant="body2" className="kn" color="text.secondary" sx={{ mt: 0.5 }}>
                {g.kn}
              </Typography>
            </Box>
          )}
        </Stack>
      </Panel>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="body2" color="text.secondary">
          Pair {(idx % list.length) + 1} of {list.length}
        </Typography>
        <Button variant="contained" endIcon={<ArrowForwardRounded />} onClick={() => next()}>
          Next pair
        </Button>
      </Stack>
    </Stack>
  );
}
