"use client";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import BadgeOutlined from "@mui/icons-material/BadgeOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import BusinessCenterOutlined from "@mui/icons-material/BusinessCenterOutlined";
import SupportAgentOutlined from "@mui/icons-material/SupportAgentOutlined";
import FlightTakeoffOutlined from "@mui/icons-material/FlightTakeoffOutlined";
import ChatOutlined from "@mui/icons-material/ChatOutlined";
import FormatQuoteRounded from "@mui/icons-material/FormatQuoteRounded";
import type { SvgIconComponent } from "@mui/icons-material";
import { Eyebrow, Tag } from "@/components/ui";
import { label } from "@/lib/client";
import { CATEGORIES, type Scenario } from "./types";

const CAT: Record<string, { icon: SvgIconComponent; color: string }> = {
  interview: { icon: BadgeOutlined, color: "#3f6e8c" },
  college: { icon: SchoolOutlined, color: "#b4792b" },
  work: { icon: BusinessCenterOutlined, color: "#4f7a5a" },
  services: { icon: SupportAgentOutlined, color: "#8a5a7a" },
  travel: { icon: FlightTakeoffOutlined, color: "#2f8a7f" },
  daily: { icon: ChatOutlined, color: "#c2703a" },
};
const catOf = (id: string) => CAT[id] ?? CAT.daily;

export function Pill({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={active}
      sx={{
        height: 40,
        px: 1.75,
        borderRadius: 100,
        border: 1,
        borderColor: active ? "transparent" : "divider",
        bgcolor: active ? "ink" : "transparent",
        color: active ? "background.default" : "text.primary",
        fontWeight: 650,
        fontSize: 13.5,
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
  const { icon: Icon, color } = catOf(s.category || "daily");
  return (
    <Box
      component={motion.div}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: Math.min(index, 10) * 0.035, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -4 }}
      sx={{ height: "100%" }}
    >
      <Card
        sx={{
          height: "100%",
          position: "relative",
          overflow: "hidden",
          backgroundImage: `linear-gradient(158deg, ${alpha(color, 0.1)} 0%, transparent 55%)`,
          transition: "border-color .22s, box-shadow .3s, transform .2s",
          "&:hover": { borderColor: alpha(color, 0.5), boxShadow: `0 20px 44px -24px ${alpha(color, 0.95)}` },
          "&:hover .go": { transform: "translateX(4px)", color },
          "&:hover .chip": { transform: "scale(1.06) rotate(-3deg)" },
        }}
      >
        <CardActionArea onClick={onOpen} disabled={disabled} sx={{ p: 1.9, height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start" }}>
          {/* corner watermark */}
          <Icon aria-hidden sx={{ position: "absolute", right: -16, bottom: -20, fontSize: 104, color: alpha(color, 0.07), transform: "rotate(-8deg)", pointerEvents: "none" }} />
          <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", mb: 1.25 }}>
            <Box className="chip" sx={{ width: 42, height: 42, borderRadius: "13px", bgcolor: color, color: "#fff", display: "grid", placeItems: "center", boxShadow: `0 10px 20px -10px ${color}`, transition: "transform .22s" }}>
              <Icon sx={{ fontSize: 22 }} />
            </Box>
            <Tag tone={s.level === "advanced" ? "ink" : s.level === "intermediate" ? "accent" : "line"}>{label(s.level)}</Tag>
          </Stack>
          <Typography component="h3" sx={{ fontWeight: 750, fontSize: 16.5, letterSpacing: "-0.015em", lineHeight: 1.25, position: "relative" }}>
            {s.title}
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 13.5, color: "text.secondary", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", position: "relative" }}>
            {s.goal || s.description}
          </Typography>
          <Box sx={{ flex: 1, minHeight: 10 }} />
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mt: 1.5, color: "text.secondary", position: "relative" }}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <FormatQuoteRounded sx={{ fontSize: 15, color }} />
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                {s.phrases.length ? `${s.phrases.length} phrases` : "Open chat"}
              </Typography>
            </Stack>
            <ArrowForwardRounded className="go" sx={{ fontSize: 19, color: "text.disabled", transition: "transform 200ms, color 200ms" }} />
          </Stack>
        </CardActionArea>
      </Card>
    </Box>
  );
}

export default function ScenarioGallery({ scenarios, onOpen, disabled }: { scenarios: Scenario[]; onOpen: (s: Scenario) => void; disabled: boolean }) {
  const groups = useMemo(
    () => CATEGORIES.map((c) => ({ ...c, items: scenarios.filter((s) => (s.category || "daily") === c.id) })).filter((g) => g.items.length),
    [scenarios],
  );
  const [cat, setCat] = useState<string | null>(null);
  const activeCat = cat ?? groups[0]?.id ?? "all";
  const shown = activeCat === "all" ? groups : groups.filter((g) => g.id === activeCat);
  let n = 0;
  return (
    <Stack spacing={2.5}>
      <Box role="group" aria-label="Filter by category" sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 0.5, mx: { xs: -2, sm: 0 }, px: { xs: 2, sm: 0 }, scrollbarWidth: "none", flexWrap: { md: "wrap" } }}>
        <Pill active={activeCat === "all"} onClick={() => setCat("all")} count={scenarios.length}>
          All
        </Pill>
        {groups.map((g) => (
          <Pill key={g.id} active={activeCat === g.id} onClick={() => setCat(g.id)} count={g.items.length}>
            {g.label}
          </Pill>
        ))}
      </Box>
      {shown.map((g) => (
        <Box key={g.id} component="section" aria-label={g.label}>
          {activeCat === "all" && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "baseline", mb: 1.25 }}>
              <Eyebrow>{g.label}</Eyebrow>
              <Box sx={{ flex: 1, height: "1px", bgcolor: "divider", alignSelf: "center" }} />
            </Stack>
          )}
          <Box sx={{ display: "grid", gap: 1.75, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0,1fr))", md: "repeat(3, minmax(0,1fr))", lg: "repeat(4, minmax(0,1fr))" } }}>
            {g.items.map((s) => (
              <ScenarioCard key={s.id} s={s} index={n++} onOpen={() => onOpen(s)} disabled={disabled} />
            ))}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
