"use client";
import Link from "next/link";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { SvgIconComponent } from "@mui/icons-material";
import Apps from "@mui/icons-material/Apps";
import AppsOutlined from "@mui/icons-material/AppsOutlined";
import { motion } from "motion/react";

/**
 * Material 3 navigation bar (phones and portrait tablets). Full width, flush to the bottom, tonal surface,
 * 64x32 pill behind the active icon (filled icon when active), labels always shown, ripple on tap.
 *
 * Height: at least 80px, and 64px of content above the home indicator on phones that have one. That keeps
 * every floating element that sits at `bottom: 104` or `bottom: calc(80-84px + safe-area)` clear of the bar.
 */
export const NAV_BAR_HEIGHT = "max(80px, calc(64px + env(safe-area-inset-bottom)))";

export type BarItem = { key: string; label: string; icon: SvgIconComponent; iconActive?: SvgIconComponent; active: boolean; href?: string; onClick?: () => void; ariaLabel?: string; expanded?: boolean };

function Item({ item }: { item: BarItem }) {
  const Icon = item.active && item.iconActive ? item.iconActive : item.icon;
  const linkProps = item.href ? { component: Link, href: item.href, "aria-current": item.active ? ("page" as const) : undefined } : { onClick: item.onClick, "aria-haspopup": "dialog" as const, "aria-expanded": item.expanded };
  return (
    <ButtonBase
      {...linkProps}
      aria-label={item.ariaLabel}
      focusRipple
      sx={{
        flex: 1,
        minWidth: 0,
        height: 64,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "4px",
        color: item.active ? "text.primary" : "text.secondary",
        borderRadius: "16px",
        WebkitTapHighlightColor: "transparent",
        "& .MuiTouchRipple-root": { color: "primary.main" },
        "&:hover .m3-pill-state, &.Mui-focusVisible .m3-pill-state": { opacity: 0.08 },
      }}
    >
      <Box sx={{ position: "relative", width: 64, height: 32, display: "grid", placeItems: "center" }}>
        {item.active && (
          <Box
            component={motion.span}
            layoutId="m3-nav-pill"
            initial={false}
            transition={{ type: "spring", stiffness: 520, damping: 38 }}
            sx={{ position: "absolute", inset: 0, borderRadius: "16px", bgcolor: "primaryContainer.main" }}
          />
        )}
        <Box className="m3-pill-state" aria-hidden sx={{ position: "absolute", inset: 0, borderRadius: "16px", bgcolor: "text.primary", opacity: 0, transition: "opacity 150ms" }} />
        <Icon sx={{ fontSize: 24, position: "relative", color: item.active ? "primaryContainer.contrastText" : "inherit" }} />
      </Box>
      <Typography component="span" sx={{ fontSize: 12, lineHeight: "16px", fontWeight: item.active ? 750 : 550, letterSpacing: "0.01em", maxWidth: "100%", px: 0.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {item.label}
      </Typography>
    </ButtonBase>
  );
}

export default function NavBar({ items, moreActive, moreOpen, onMore }: { items: BarItem[]; moreActive: boolean; moreOpen: boolean; onMore: () => void }) {
  const all: BarItem[] = [...items, { key: "more", label: "More", icon: AppsOutlined, iconActive: Apps, active: moreActive || moreOpen, onClick: onMore, ariaLabel: "All sections", expanded: moreOpen }];
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        display: { xs: "flex", md: "none" },
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (t) => t.zIndex.appBar,
        height: NAV_BAR_HEIGHT,
        pb: "env(safe-area-inset-bottom)",
        px: 1,
        bgcolor: "surfaceContainer",
        borderTop: 1,
        borderColor: "divider",
        boxShadow: "0 -6px 18px -14px rgba(40,22,10,.35)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Box sx={{ display: "flex", width: "100%", maxWidth: 560, gap: 0.5 }}>
        {all.map((it) => (
          <Item key={it.key} item={it} />
        ))}
      </Box>
    </Box>
  );
}
