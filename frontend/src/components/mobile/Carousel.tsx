"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";

export type Slide = { key: string; href: string; title: string; text?: string; meta?: string; cta: string };

/** Card tones cycle so neighbours never match. */
const TONES = [
  { bg: "ink", fg: "background.default", sub: "background.default", chip: "rgba(255,255,255,.18)" },
  { bg: "primaryContainer.main", fg: "primaryContainer.contrastText", sub: "primaryContainer.contrastText", chip: "rgba(255,255,255,.4)" },
  { bg: "tertiaryContainer.main", fg: "tertiaryContainer.contrastText", sub: "tertiaryContainer.contrastText", chip: "rgba(255,255,255,.4)" },
  { bg: "secondaryContainer.main", fg: "secondaryContainer.contrastText", sub: "text.secondary", chip: "rgba(255,255,255,.45)" },
] as const;

/**
 * M3 multi-browse carousel: native horizontal swipe with scroll snap (works with touch, trackpad and keyboard),
 * edge-to-edge bleed so the next card peeks in, and page dots that follow the scroll.
 */
export default function Carousel({ slides, loading, empty, label }: { slides: Slide[]; loading: boolean; empty: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const onScroll = () => {
    const el = ref.current;
    if (!el || !el.firstElementChild) return;
    const w = (el.firstElementChild as HTMLElement).offsetWidth + 12;
    setAt(Math.min(slides.length - 1, Math.round(el.scrollLeft / w)));
  };

  if (loading)
    return (
      <Box sx={{ display: "flex", gap: 1.5, overflow: "hidden" }}>
        <Skeleton variant="rounded" sx={{ flex: "0 0 78%", height: 196, borderRadius: "28px" }} />
        <Skeleton variant="rounded" sx={{ flex: "0 0 40%", height: 196, borderRadius: "28px" }} />
      </Box>
    );
  if (!slides.length)
    return (
      <Box sx={{ p: 2.5, borderRadius: "24px", bgcolor: "surfaceContainer", color: "text.secondary" }}>
        <Typography sx={{ fontSize: 14 }}>{empty}</Typography>
      </Box>
    );

  return (
    <Box>
      <Box
        ref={ref}
        onScroll={onScroll}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        sx={{
          display: "flex",
          gap: 1.5,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          scrollPaddingInline: "16px",
          overscrollBehaviorX: "contain",
          mx: { xs: -2, sm: -3 },
          px: { xs: 2, sm: 3 },
          pb: 0.5,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {slides.map((s, i) => {
          const t = TONES[i % TONES.length];
          return (
            <ButtonBase
              key={s.key}
              component={Link}
              href={s.href}
              aria-roledescription="slide"
              aria-label={`${s.title}. ${s.cta}`}
              sx={{
                flex: { xs: "0 0 78%", sm: "0 0 300px" },
                scrollSnapAlign: "start",
                minHeight: 196,
                borderRadius: "28px",
                p: 2.5,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "space-between",
                textAlign: "left",
                bgcolor: t.bg,
                color: t.fg,
                position: "relative",
                overflow: "hidden",
                transition: "transform 200ms cubic-bezier(0.2,0,0,1)",
                "&:active": { transform: "scale(0.98)" },
                "& .MuiTouchRipple-root": { color: "currentColor" },
              }}
            >
              <Box aria-hidden sx={{ position: "absolute", right: -40, top: -40, width: 140, height: 140, borderRadius: "50%", bgcolor: "currentColor", opacity: 0.06 }} />
              <Box sx={{ position: "relative", width: "100%" }}>
                {s.meta && (
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", height: 24, px: 1.25, borderRadius: "8px", bgcolor: t.chip, fontSize: 12, fontWeight: 650 }}>
                    {s.meta}
                  </Box>
                )}
                <Typography sx={{ fontSize: 20, lineHeight: "26px", fontWeight: 800, letterSpacing: "-0.02em", mt: 1.25, color: "inherit" }}>{s.title}</Typography>
                {s.text && (
                  <Typography sx={{ fontSize: 13.5, lineHeight: "19px", mt: 0.5, color: t.sub, opacity: 0.9, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {s.text}
                  </Typography>
                )}
              </Box>
              <Box component="span" sx={{ position: "relative", mt: 2, display: "inline-flex", alignItems: "center", gap: 0.75, height: 40, px: 2, borderRadius: 100, bgcolor: "primary.main", color: "primary.contrastText", fontSize: 14, fontWeight: 650 }}>
                {s.cta} <ArrowForwardRounded sx={{ fontSize: 18 }} />
              </Box>
            </ButtonBase>
          );
        })}
        <Box aria-hidden sx={{ flex: "0 0 4px" }} />
      </Box>
      {slides.length > 1 && (
        <Box aria-hidden sx={{ display: "flex", justifyContent: "center", gap: 0.75, mt: 1.5 }}>
          {slides.map((s, i) => (
            <Box key={s.key} sx={{ height: 6, width: i === at ? 20 : 6, borderRadius: 6, bgcolor: i === at ? "primary.main" : "divider", transition: "width 250ms cubic-bezier(0.2,0,0,1), background-color 250ms" }} />
          ))}
        </Box>
      )}
    </Box>
  );
}
