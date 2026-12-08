"use client";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import { Eyebrow, Tag } from "@/components/ui";
import { label } from "@/lib/client";
import { CATEGORIES, type Scenario } from "./types";

export function Pill({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={active}
      sx={{
        height: 40,
        px: 2,
        borderRadius: 100,
        border: 1,
        borderColor: active ? "transparent" : "divider",
        bgcolor: active ? "ink" : "transparent",
        color: active ? "background.default" : "text.primary",
        fontWeight: 650,
        fontSize: 14,
        gap: 0.75,
        whiteSpace: "nowrap",
        flexShrink: 0,
        transition: "background-color 160ms, color 160ms",
        "&:hover": { bgcolor: active ? "ink" : "surfaceContainer" },
      }}
    >
      {children}
      {count !== undefined && (
        <Box component="span" sx={{ opacity: 0.6, fontWeight: 500 }}>
          {count}
        </Box>
      )}
    </ButtonBase>
  );
}

function ScenarioCard({ s, onOpen, index, disabled }: { s: Scenario; onOpen: () => void; index: number; disabled: boolean }) {
  const reduce = useReducedMotion();
  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -4 }}
      sx={{ height: "100%" }}
    >
      <Card sx={{ height: "100%", "&:hover .go": { transform: "translateX(3px)", color: "primary.main" } }}>
        <CardActionArea onClick={onOpen} disabled={disabled} sx={{ p: { xs: 2.25, sm: 2.5 }, height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start" }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
            <Tag tone={s.level === "advanced" ? "ink" : s.level === "intermediate" ? "accent" : "line"}>{label(s.level)}</Tag>
          </Stack>
          <Typography component="h3" sx={{ fontWeight: 750, fontSize: 18, letterSpacing: "-0.02em", lineHeight: 1.25 }}>
            {s.title}
          </Typography>
          {s.goal ? (
            <Stack direction="row" spacing={1} sx={{ mt: 1.25, alignItems: "flex-start" }}>
              <FlagOutlined sx={{ fontSize: 17, mt: "3px", color: "primary.main", flexShrink: 0 }} />
              <Typography className="serif" sx={{ fontSize: 17.5, lineHeight: 1.3, color: "text.primary" }}>
                {s.goal}
              </Typography>
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {s.description}
            </Typography>
          )}
          <Box sx={{ flex: 1 }} />
          <Stack direction="row" sx={{ mt: 2, alignItems: "center", justifyContent: "space-between", color: "text.secondary" }}>
            <Typography variant="caption">{s.phrases.length ? `${s.phrases.length} useful phrases` : "Open conversation"}</Typography>
            <ArrowForwardRounded className="go" sx={{ fontSize: 20, transition: "transform 200ms, color 200ms" }} />
          </Stack>
        </CardActionArea>
      </Card>
    </Box>
  );
}

export default function ScenarioGallery({ scenarios, onOpen, disabled }: { scenarios: Scenario[]; onOpen: (s: Scenario) => void; disabled: boolean }) {
  const [cat, setCat] = useState<string>("all");
  const groups = useMemo(
    () => CATEGORIES.map((c) => ({ ...c, items: scenarios.filter((s) => (s.category || "daily") === c.id) })).filter((g) => g.items.length),
    [scenarios],
  );
  const shown = cat === "all" ? groups : groups.filter((g) => g.id === cat);
  let n = 0;
  return (
    <Stack spacing={3}>
      <Box role="group" aria-label="Filter by category" sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 0.5, mx: { xs: -2, sm: 0 }, px: { xs: 2, sm: 0 }, scrollbarWidth: "none", flexWrap: { md: "wrap" } }}>
        <Pill active={cat === "all"} onClick={() => setCat("all")} count={scenarios.length}>
          All
        </Pill>
        {groups.map((g) => (
          <Pill key={g.id} active={cat === g.id} onClick={() => setCat(g.id)} count={g.items.length}>
            {g.label}
          </Pill>
        ))}
      </Box>
      {shown.map((g) => (
        <Box key={g.id} component="section" aria-label={g.label}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "baseline", mb: 1.5 }}>
            <Eyebrow>{g.label}</Eyebrow>
            <Box sx={{ flex: 1, height: "1px", bgcolor: "divider", alignSelf: "center" }} />
          </Stack>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0,1fr))", lg: "repeat(3, minmax(0,1fr))" } }}>
            {g.items.map((s) => (
              <ScenarioCard key={s.id} s={s} index={n++} onOpen={() => onOpen(s)} disabled={disabled} />
            ))}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
