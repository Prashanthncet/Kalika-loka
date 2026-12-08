"use client";
import Link from "next/link";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Eyebrow, Panel, Tag } from "@/components/ui";
import { CEFR, CEFR_INFO, SKILL_LABEL, type PlacementResult } from "./cefr";

/** Per-skill bars that grow in. Scores are rough estimates from a few questions each. */
export function SkillBars({ result, dark }: { result: PlacementResult; dark?: boolean }) {
  return (
    <Stack spacing={1.6}>
      {result.skills.map((s, i) => (
        <Box key={s.skill}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 0.6 }}>
            <Typography sx={{ fontWeight: 650, fontSize: 14.5 }}>{SKILL_LABEL[s.skill]}</Typography>
            <Typography sx={{ fontSize: 13, color: dark ? "rgba(244,238,228,.7)" : "text.secondary" }}>
              {s.level ? (
                <>
                  <b>{s.level}</b> · {s.correct}/{s.answered} right
                </>
              ) : (
                "no questions"
              )}
            </Typography>
          </Stack>
          <Box sx={{ position: "relative", height: 8, borderRadius: 8, bgcolor: dark ? "rgba(255,255,255,.1)" : "surfaceContainerHigh", overflow: "hidden" }}>
            {/* level ticks */}
            {CEFR.slice(1).map((_, k) => (
              <Box key={k} sx={{ position: "absolute", top: 0, bottom: 0, left: `${((k + 1) / CEFR.length) * 100}%`, width: "2px", bgcolor: dark ? "espresso" : "background.paper", zIndex: 1 }} />
            ))}
            <Box
              component={motion.div}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, s.score)}%` }}
              transition={{ duration: 0.9, delay: 0.2 + i * 0.08, ease: [0.2, 0, 0, 1] }}
              sx={{ height: "100%", borderRadius: 8, bgcolor: dark ? "#e29358" : "primary.main" }}
            />
          </Box>
        </Box>
      ))}
      <Stack direction="row" sx={{ justifyContent: "space-between", px: "2px" }} aria-hidden>
        {CEFR.map((c) => (
          <Typography key={c} className="mono" sx={{ fontSize: 10.5, opacity: 0.55, width: `${100 / CEFR.length}%`, textAlign: "center" }}>
            {c}
          </Typography>
        ))}
      </Stack>
    </Stack>
  );
}

/** Result card on /path: the big level letter in serif, plain-words meaning, skill bars. */
export default function CefrCard({ result, at, kannada, profileLevel, onApplyLevel, applying }: { result: PlacementResult; at: string; kannada: boolean; profileLevel: string; onApplyLevel: () => void; applying: boolean }) {
  const info = CEFR_INFO[result.cefr];
  const differs = info.profile !== profileLevel;
  return (
    <Panel tone="espresso" pad={3.5}>
      <Box aria-hidden sx={{ position: "absolute", right: -60, top: -60, width: 220, height: 220, borderRadius: "50%", border: "1px solid rgba(226,147,88,.25)" }} />
      <Box aria-hidden sx={{ position: "absolute", right: -20, top: -20, width: 140, height: 140, borderRadius: "50%", border: "1px solid rgba(226,147,88,.18)" }} />
      <Eyebrow color="#e29358">Your level · estimate</Eyebrow>
      <Stack direction="row" spacing={2.5} sx={{ alignItems: "flex-end", mt: 1, position: "relative" }}>
        <Typography
          component={motion.p}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="serif"
          sx={{ fontSize: { xs: 96, md: 120 }, lineHeight: 0.85, letterSpacing: "-0.03em", color: "#f4eee4 !important" }}
        >
          {result.cefr}
        </Typography>
        <Box sx={{ pb: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: { xs: 22, md: 26 }, letterSpacing: "-0.03em", lineHeight: 1.1 }}>{info.name}</Typography>
          <Typography sx={{ fontSize: 13, opacity: 0.7, mt: 0.5 }}>
            {result.correct}/{result.answered} right · {result.confidence} confidence · {new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
          </Typography>
        </Box>
      </Stack>
      <Typography sx={{ mt: 2.5, fontSize: 15, lineHeight: 1.6, opacity: 0.88, maxWidth: 520 }}>{info.means}</Typography>
      {kannada && (
        <Typography className="kn" lang="kn" sx={{ mt: 1, fontSize: 15, opacity: 0.75 }}>
          {info.kn}
        </Typography>
      )}
      <Box sx={{ mt: 3 }}>
        <SkillBars result={result} dark />
      </Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 3, alignItems: { sm: "center" } }}>
        {differs ? (
          <Button variant="contained" onClick={onApplyLevel} disabled={applying}>
            Set my profile level to {info.profile}
          </Button>
        ) : (
          <Tag tone="sage" sx={{ alignSelf: "flex-start" }}>Profile level matches</Tag>
        )}
        <Button component={Link} href="/path/placement" sx={{ color: "#f4eee4", border: "1px solid rgba(244,238,228,.25)" }}>
          Retake the test
        </Button>
      </Stack>
    </Panel>
  );
}
