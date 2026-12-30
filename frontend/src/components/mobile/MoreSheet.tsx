"use client";
import Link from "next/link";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import Typography from "@mui/material/Typography";
import { motion } from "motion/react";
import { nav, navGroups, sectionFor } from "../nav";

/**
 * Material 3 modal bottom sheet with every section, grouped like the desktop rail. Swipe down (or tap the
 * scrim) to close. Tiles: tonal icon, label and the section's one-line hint.
 */
export default function MoreSheet({ open, onOpen, onClose, path, disabled }: { open: boolean; onOpen: () => void; onClose: () => void; path: string; disabled?: string[] }) {
  const current = sectionFor(path)?.href;
  const off = new Set(disabled ?? []);
  const groups = off.size ? navGroups.map((g) => ({ ...g, items: g.items.filter((n) => !off.has(n.href)) })).filter((g) => g.items.length) : navGroups;
  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      disableSwipeToOpen
      disableDiscovery
      sx={{ display: { md: "none" } }}
      slotProps={{
        paper: {
          "aria-label": "All sections",
          sx: {
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: "88dvh",
            bgcolor: "surfaceContainerLow",
            backgroundImage: "none",
            pb: "calc(16px + env(safe-area-inset-bottom))",
            mx: "auto",
            maxWidth: 640,
          },
        },
      }}
    >
      {/* drag handle */}
      <Box sx={{ display: "flex", justifyContent: "center", pt: 1.5, pb: 1 }}>
        <Box aria-hidden sx={{ width: 32, height: 4, borderRadius: 4, bgcolor: "text.disabled", opacity: 0.6 }} />
      </Box>
      <Typography component="h2" sx={{ px: 3, pt: 0.5, pb: 1, fontSize: 22, lineHeight: "28px", fontWeight: 750, letterSpacing: "-0.02em" }}>
        All sections
      </Typography>
      <Box component="nav" aria-label="All sections" sx={{ overflowY: "auto", px: 2, pb: 1 }}>
        {groups.map((g) => (
          <Box key={g.title} sx={{ mt: 1.5 }}>
            <Typography variant="overline" component="h3" sx={{ display: "block", px: 1, mb: 0.75, color: "text.secondary", lineHeight: "20px" }}>
              {g.title}
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "1fr 1fr 1fr" }, gap: 1 }}>
              {g.items.map((n) => {
                const active = current === n.href;
                const Icon = active && n.iconActive ? n.iconActive : n.icon;
                const k = nav.indexOf(n);
                return (
                  <Box key={n.href} component={motion.div} initial={open ? { opacity: 0, y: 10 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.04 + k * 0.018, ease: [0.2, 0, 0, 1] }} sx={{ minWidth: 0 }}>
                    <ButtonBase
                      component={Link}
                      href={n.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      sx={{
                        width: "100%",
                        height: "100%",
                        minHeight: 72,
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "flex-start",
                        gap: 1.25,
                        p: 1.25,
                        borderRadius: "16px",
                        textAlign: "left",
                        bgcolor: active ? "primaryContainer.main" : "surfaceContainer",
                        color: active ? "primaryContainer.contrastText" : "text.primary",
                        "& .MuiTouchRipple-root": { color: "primary.main" },
                      }}
                    >
                      <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: "12px", display: "grid", placeItems: "center", bgcolor: active ? "primary.main" : "surfaceContainerHigh", color: active ? "primary.contrastText" : "primary.main" }}>
                        <Icon sx={{ fontSize: 22 }} />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography component="span" sx={{ display: "block", fontSize: 14, lineHeight: "20px", fontWeight: 700, letterSpacing: "-0.005em" }}>
                          {n.label}
                        </Typography>
                        {n.hint && (
                          <Typography component="span" sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 11.5, lineHeight: "16px", color: active ? "inherit" : "text.secondary", opacity: active ? 0.85 : 1, mt: 0.25 }}>
                            {n.hint}
                          </Typography>
                        )}
                      </Box>
                    </ButtonBase>
                  </Box>
                );
              })}
            </Box>
          </Box>
        ))}
      </Box>
    </SwipeableDrawer>
  );
}
