"use client";
import Link from "next/link";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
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

/** Small pictures of each game, drawn with type and tiles (no images). */
function Art({ id }: { id: Game["id"] }) {
  const tile = { px: 1.25, py: 0.6, borderRadius: "10px", fontWeight: 700, fontSize: 15, border: "1.5px solid", display: "inline-block" } as const;
  if (id === "gap")
    return (
      <Typography sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.35 }}>
        I went{" "}
        <Box component="span" sx={{ display: "inline-block", minWidth: 52, borderBottom: "3px dashed", borderColor: "primary.main", textAlign: "center" }}>
          <Box component="span" className="serif" sx={{ color: "primary.main", fontWeight: 400 }}>to</Box>
        </Box>{" "}
        Hubballi.
      </Typography>
    );
  if (id === "spell")
    return (
      <Stack direction="row" sx={{ gap: 0.75 }}>
        {["b", "e", "a", "u"].map((l, i) => (
          <Box key={i} sx={{ ...tile, width: 40, textAlign: "center", fontFamily: "var(--font-mono, monospace)", bgcolor: i === 2 ? "sage.soft" : "paperRaised", borderColor: i === 2 ? "sage.main" : "primary.main", color: i === 2 ? "sage.main" : "text.primary" }}>{l}</Box>
        ))}
        <Box sx={{ ...tile, borderStyle: "dashed", borderColor: "primary.main", color: "primary.main" }}>…</Box>
      </Stack>
    );
  if (id === "sprint")
    return (
      <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap", alignItems: "center" }}>
        <Box sx={{ ...tile, bgcolor: "paperRaised", borderColor: "primary.main", color: "text.primary" }}>big</Box>
        <Typography className="serif" sx={{ fontSize: 24, color: "#e29358" }}>=</Typography>
        <Box sx={{ ...tile, bgcolor: "#e29358", borderColor: "transparent", color: "#fff" }}>large</Box>
        <Box sx={{ ...tile, bgcolor: "transparent", borderColor: "currentColor", opacity: 0.6 }}>hot ≠ cold</Box>
      </Stack>
    );
  if (id === "polite")
    return (
      <Typography sx={{ fontSize: { xs: 20, md: 22 }, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.35 }}>
        <Box component="span" sx={{ textDecoration: "line-through", textDecorationColor: "#e29358", textDecorationThickness: 3, opacity: 0.6 }}>Give leave.</Box>{" "}
        <Box component="span" className="serif" sx={{ color: "#e29358", fontWeight: 400 }}>
          Could I take leave on Friday, please?
        </Box>
      </Typography>
    );
  if (id === "detective")
    return (
      <Typography sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.35 }}>
        I am{" "}
        <Box component="span" sx={{ textDecoration: "line-through", textDecorationColor: "#e29358", textDecorationThickness: 3, opacity: 0.6 }}>
          having
        </Box>{" "}
        <Box component="span" className="serif" sx={{ color: "#e29358", fontWeight: 400 }}>
          have
        </Box>{" "}
        two brothers.
      </Typography>
    );
  if (id === "order")
    return (
      <Stack direction="row" sx={{ gap: 0.75, flexWrap: "wrap" }}>
        {["college", "I", "to", "go"].map((w, i) => (
          <Box key={w} component={motion.span} initial={{ rotate: 0 }} animate={{ rotate: [-4, 3, -2, 5][i] }} transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.3 + i * 0.08 }} sx={{ ...tile, bgcolor: "paperRaised", borderColor: "primary.main", color: "text.primary" }}>
            {w}
          </Box>
        ))}
      </Stack>
    );
  return (
    <Stack direction="row" sx={{ gap: 1 }}>
      <Box sx={{ ...tile, width: 64, height: 76, display: "grid", placeItems: "center", bgcolor: "primaryContainer.main", color: "primary.main", ".dark &": { bgcolor: "espresso", color: "#e29358" }, borderColor: "transparent" }}>
        <span className="serif" style={{ fontSize: 26, fontWeight: 400 }}>
          ಕ
        </span>
      </Box>
      <Box sx={{ ...tile, width: 64, height: 76, display: "grid", placeItems: "center", bgcolor: "paperRaised", borderColor: "primary.main", fontSize: 14 }}>brave</Box>
      <Box sx={{ ...tile, width: 64, height: 76, display: "grid", placeItems: "center", bgcolor: "sage.soft", borderColor: "sage.main", color: "sage.main", fontSize: 11, lineHeight: 1.2, fontWeight: 600, p: 0.75 }}>not afraid</Box>
    </Stack>
  );
}

function GameTile({ g, index }: { g: Game; index: number }) {
  const look = LOOK[g.id];
  const feature = look.tone === "espresso";
  const muted = "text.secondary";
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
          bgcolor: feature || look.tone === "accent" ? "primaryContainer.main" : "surfaceContainerLow",
          color: feature || look.tone === "accent" ? "primaryContainer.contrastText" : "text.primary",
          ...(feature ? { ".dark &": { bgcolor: "espresso", color: "#f4eee4" } } : {}),
          transition: "box-shadow 240ms",
          "&:hover": { boxShadow: "0 36px 70px -40px rgba(60,35,15,.6)", "& .play-arrow": { transform: "translateX(4px)" } },
          "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 3 },
        }}
      >
        <Typography variant="overline" sx={{ color: "primary.main" }}>
          Game {index + 1}
        </Typography>
        <Box sx={{ mt: 2.5, mb: { xs: 2, md: 3 }, minHeight: { md: 80 } }}>
          <Art id={g.id} />
        </Box>
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontSize: { xs: 30, md: 34 }, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
          {look.lead}{" "}
          <Box component="em" className="serif" sx={{ fontWeight: 400, color: "primary.main" }}>
            {look.accent}
          </Box>
        </Typography>
        <Typography sx={{ mt: 1, color: muted, fontSize: 15 }}>{g.blurb}</Typography>
        <Stack direction="row" sx={{ mt: 3, pt: 2, borderTop: "1px solid", borderColor: "divider", alignItems: "flex-end", gap: 3 }}>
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
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 2, height: 44, borderRadius: 100, bgcolor: "ink", color: "background.default", ...(feature ? { ".dark &": { bgcolor: "primary.main", color: "#fff" } } : {}), fontWeight: 700, fontSize: 15 }}>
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
      <title>Games · Akshara Loka</title>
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
