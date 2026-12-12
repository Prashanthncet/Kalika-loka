"use client";
import Link from "next/link";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import { GameArt } from "@/components/art/GameArt";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { useApi } from "@/lib/client";

type Game = { id: "detective" | "order" | "pairs" | "gap" | "spell" | "sprint" | "polite"; title: string; blurb: string; best: number; plays: number; bestCombo: number };
type Hub = { xpPerRound: number; games: Game[] };

const LOOK: Record<Game["id"], { tone: "espresso" | "accent" | "paper"; accent: string; lead: string }> = {
  detective: { tone: "espresso", accent: "Detective", lead: "Error" },
  order: { tone: "accent", accent: "Order", lead: "Sentence" },
  pairs: { tone: "paper", accent: "Pairs", lead: "Vocabulary" },
  gap: { tone: "espresso", accent: "Gap", lead: "Fill the" },
  spell: { tone: "paper", accent: "Bee", lead: "Spell" },
  sprint: { tone: "accent", accent: "Sprint", lead: "Word" },
  polite: { tone: "espresso", accent: "Right", lead: "Say It" },
};

/**
 * Grid spans that keep every row full: with 7 games the first and last tiles are wide on desktop
 * (8 + 4 | 4 + 4 + 4 | 4 + 8), and on tablets an odd last tile takes the whole row.
 */
function span(i: number, n: number) {
  const md = n % 3 === 1 && n > 3 ? (i === 0 || i === n - 1 ? 8 : 4) : n % 3 === 2 && i >= n - 2 ? 6 : 4;
  const sm = n % 2 === 1 && i === n - 1 ? 12 : 6;
  return { xs: 12, sm, md };
}

function GameTile({ g, index }: { g: Game; index: number }) {
  const look = LOOK[g.id];
  const dark = look.tone === "espresso";
  const muted = dark ? "#cdbdaa" : "text.secondary";
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }} whileHover={{ y: -6 }} sx={{ height: "100%" }}>
      <Box
        component={Link}
        href={`/games/${g.id}`}
        aria-label={`Play ${g.title}`}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          minHeight: { xs: 0, md: 380 },
          p: { xs: 3, md: 3.5 },
          borderRadius: "24px",
          textDecoration: "none",
          border: "1px solid",
          borderColor: look.tone === "paper" ? "divider" : "transparent",
          bgcolor: dark ? "espresso" : look.tone === "accent" ? "primaryContainer.main" : "surfaceContainerLow",
          color: dark ? "#f4eee4" : look.tone === "accent" ? "primaryContainer.contrastText" : "text.primary",
          transition: "box-shadow 240ms",
          "&:hover": { boxShadow: "0 36px 70px -40px rgba(60,35,15,.6)", "& .play-arrow": { transform: "translateX(4px)" } },
          "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 3 },
        }}
      >
        <Typography variant="overline" sx={{ color: dark ? "#e29358" : "primary.main" }}>
          Game {index + 1}
        </Typography>
        <Box sx={{ mt: 1.5, mb: { xs: 1.5, md: 2 }, mx: -1, maxWidth: 340 }}>
          <GameArt id={g.id} tone={look.tone} />
        </Box>
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontSize: { xs: 30, md: 34 }, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
          {look.lead}{" "}
          <Box component="em" className="serif" sx={{ fontWeight: 400, color: dark ? "#e29358" : "primary.main" }}>
            {look.accent}
          </Box>
        </Typography>
        <Typography sx={{ mt: 1, color: muted, fontSize: 15 }}>{g.blurb}</Typography>
        <Stack direction="row" sx={{ mt: 3, pt: 2, borderTop: "1px solid", borderColor: dark ? "rgba(244,238,228,.14)" : "divider", alignItems: "flex-end", gap: 3 }}>
          <Box>
            <Typography sx={{ fontSize: 26, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{g.best || "—"}</Typography>
            <Typography className="serif" sx={{ fontSize: 15, color: muted }}>
              best score
            </Typography>
          </Box>
          <Box>
            <Typography sx={{ fontSize: 26, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.04em" }}>{g.plays}</Typography>
            <Typography className="serif" sx={{ fontSize: 15, color: muted }}>
              {g.plays === 1 ? "round" : "rounds"}
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 2, height: 44, borderRadius: 100, bgcolor: dark ? "primary.main" : "ink", color: dark ? "#fff" : "background.default", fontWeight: 700, fontSize: 15 }}>
            Play <ArrowForwardRounded className="play-arrow" sx={{ fontSize: 18, transition: "transform 200ms" }} />
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}

export default function Page() {
  const hub = useApi<Hub>("/games");
  return (
    <>
      <title>Games · Kalika Loka</title>
      <PageHeader
        eyebrow="Play to practise"
        title="Five-minute games,"
        accent="real English"
        subtitle={`Rounds of 8 from a built-in bank, so they work without the AI. Each finished round earns ${hub.data?.xpPerRound ?? 8} XP and counts towards your streak.`}
      />
      {hub.loading && <LoadingBlock rows={2} />}
      {hub.error && <ErrorRetry error={hub.error} onRetry={hub.reload} />}
      {hub.data && (
        <Grid container spacing={{ xs: 2, md: 2.5 }}>
          {hub.data.games.map((g, i, all) => (
            <Grid key={g.id} size={span(i, all.length)}>
              <GameTile g={g} index={i} />
            </Grid>
          ))}
        </Grid>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
        Tip: at the end of a Detective or Order round, <em>More rounds (AI)</em> asks the tutor for five fresh items at your level. It is optional and slower.
      </Typography>
    </>
  );
}
