"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import AppsRounded from "@mui/icons-material/AppsRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { motion } from "motion/react";
import VoicePicker from "./VoicePicker";
import { mobileNav, nav, navGroups, type NavItem } from "./nav";

const RAIL = 264;
const BOTTOM = 76;

function isActive(path: string, href: string, all: NavItem[]) {
  if (path === href) return true;
  // prefix match unless a longer sibling matches better
  return path.startsWith(href + "/") && !all.some((n) => n.href.length > href.length && path.startsWith(n.href));
}

/** Wordmark: "Kalika Loka" with the Kannada name underneath. */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <Box component={Link} href="/dashboard" aria-label="Kalika Loka home" sx={{ textDecoration: "none", color: "text.primary", display: "flex", alignItems: "center", gap: 1.25 }}>
      <Box
        aria-hidden
        sx={{
          width: 34,
          height: 34,
          borderRadius: "11px",
          display: "grid",
          placeItems: "center",
          bgcolor: "ink",
          color: "background.default",
          boxShadow: "inset 0 -3px 0 rgba(0,0,0,.25)",
        }}
      >
        <Box component="span" className="serif" sx={{ fontSize: 21, lineHeight: 1, mt: "1px" }}>
          K
        </Box>
      </Box>
      <Box sx={{ lineHeight: 1 }}>
        <Typography sx={{ fontWeight: 800, letterSpacing: "-0.04em", fontSize: 18, lineHeight: 1 }}>
          Kalika<Box component="span" className="serif" sx={{ color: "primary.main", fontSize: 20, ml: 0.4 }}>Loka</Box>
        </Typography>
        {!compact && (
          <Typography lang="kn" className="kn" sx={{ fontSize: 11.5, color: "text.secondary", mt: 0.4, letterSpacing: "0.02em" }}>
            ಕಲಿಕಾ ಲೋಕ · world of learning
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function RailLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  return (
    <Box
      component={Link}
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 1.5,
        py: 0.8,
        borderRadius: "12px",
        textDecoration: "none",
        color: active ? "background.default" : "text.secondary",
        fontWeight: 600,
        fontSize: 14.5,
        transition: "color 160ms, background-color 160ms",
        "&:hover": { color: active ? "background.default" : "text.primary", bgcolor: active ? undefined : "surfaceContainer" },
      }}
    >
      {active && (
        <Box
          component={motion.span}
          layoutId="rail-active"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
          sx={{ position: "absolute", inset: 0, borderRadius: "12px", bgcolor: "ink", zIndex: 0 }}
        />
      )}
      <item.icon sx={{ fontSize: 20, position: "relative", zIndex: 1 }} />
      <Box component="span" sx={{ position: "relative", zIndex: 1 }}>
        {item.label}
      </Box>
    </Box>
  );
}

function GroupedNav({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  return (
    <Box component="nav" aria-label="Main" sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}>
      {navGroups.map((g) => (
        <Box key={g.title}>
          <Typography variant="overline" sx={{ display: "block", px: 1.5, mb: 0.5, color: "text.disabled" }}>
            {g.title}
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            {g.items.map((n) => (
              <RailLink key={n.href} item={n} active={isActive(path, n.href, nav)} onClick={onNavigate} />
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export default function AppShell({ user, children }: { user: { name: string; guest: boolean }; title?: string; children: React.ReactNode }) {
  const path = usePathname();
  const { mode, setMode } = useColorScheme();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [more, setMore] = useState(false);
  const current = nav.find((n) => isActive(path, n.href, nav));
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex" }}>
      {/* Side rail: tablet landscape and up */}
      <Box
        component="aside"
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          width: RAIL,
          flexShrink: 0,
          position: "sticky",
          top: 0,
          height: "100dvh",
          borderRight: 1,
          borderColor: "divider",
          bgcolor: "surfaceContainerLow",
        }}
      >
        <Box sx={{ px: 2.5, pt: 3, pb: 2.5 }}>
          <Wordmark />
        </Box>
        <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, pb: 2 }}>
          <GroupedNav path={path} />
        </Box>
        <Box sx={{ m: 1.5, p: 2, borderRadius: "16px", bgcolor: "espresso", color: "#f4eee4", position: "relative", overflow: "hidden", "@media (max-height: 980px)": { display: "none" } }}>
          <Box aria-hidden sx={{ position: "absolute", right: -30, top: -30, width: 110, height: 110, borderRadius: "50%", bgcolor: "rgba(226,147,88,.25)", filter: "blur(18px)" }} />
          <Typography className="serif" sx={{ fontSize: 20, lineHeight: 1.1, position: "relative" }}>
            Runs fully offline
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: "#cdbdaa", mt: 0.75, position: "relative" }}>
            Your tutor is a local model on this computer. Nothing you say leaves it.
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* Top bar */}
        <Box
          component="header"
          sx={{
            position: "sticky",
            top: 0,
            zIndex: (t) => t.zIndex.appBar,
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            px: { xs: 2, sm: 3, lg: 5 },
            pt: "env(safe-area-inset-top)",
            minHeight: 64,
            bgcolor: scrolled ? "rgba(var(--mui-palette-background-defaultChannel) / 0.82)" : "transparent",
            backdropFilter: scrolled ? "saturate(1.4) blur(14px)" : "none",
            borderBottom: 1,
            borderColor: scrolled ? "divider" : "transparent",
            transition: "background-color 200ms, border-color 200ms",
          }}
        >
          <Box sx={{ display: { md: "none" }, flex: 1 }}>
            <Wordmark compact />
          </Box>
          <Box sx={{ flex: 1, display: { xs: "none", md: "flex" }, alignItems: "baseline", gap: 1.25 }}>
            {current && (
              <>
                <Typography sx={{ fontWeight: 700, letterSpacing: "-0.02em" }}>{current.label}</Typography>
                {current.hint && (
                  <Typography className="serif" sx={{ color: "text.secondary", fontSize: 17 }}>
                    {current.hint}
                  </Typography>
                )}
              </>
            )}
          </Box>
          <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
            <IconButton onClick={() => setMode(mode === "dark" ? "light" : "dark")} aria-label="Toggle light or dark theme">
              <DarkModeOutlined sx={{ ".dark &": { display: "none" } }} />
              <LightModeOutlined sx={{ display: "none", ".dark &": { display: "block" } }} />
            </IconButton>
          </Tooltip>
          <VoicePicker />
          <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Account menu" aria-haspopup="menu">
            <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", color: "primary.contrastText", fontWeight: 700, fontSize: 15 }}>
              {user.name.slice(0, 1).toUpperCase()}
            </Avatar>
          </IconButton>
          <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
            <MenuItem disabled sx={{ opacity: "1 !important", flexDirection: "column", alignItems: "flex-start" }}>
              <Typography variant="body2" sx={{ fontWeight: 650 }}>
                {user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user.guest ? "Learning on this device" : ""}
              </Typography>
            </MenuItem>
            <MenuItem component={Link} href="/profile" onClick={() => setAnchor(null)}>
              Profile, tutor memory and data
            </MenuItem>
            <MenuItem component={Link} href="/progress" onClick={() => setAnchor(null)}>
              Progress
            </MenuItem>
          </Menu>
        </Box>

        <Box
          component="main"
          sx={{
            flex: 1,
            width: "100%",
            maxWidth: 1240,
            mx: "auto",
            px: { xs: 2, sm: 3, lg: 5 },
            pt: { xs: 1.5, md: 3 },
            pb: { xs: `calc(${BOTTOM}px + 32px + env(safe-area-inset-bottom))`, md: 8 },
          }}
        >
          {children}
        </Box>
      </Box>

      {/* Bottom bar: phones and portrait tablets */}
      <Box
        component="nav"
        aria-label="Main"
        sx={{
          display: { xs: "flex", md: "none" },
          position: "fixed",
          left: 10,
          right: 10,
          bottom: "calc(10px + env(safe-area-inset-bottom))",
          zIndex: (t) => t.zIndex.appBar,
          height: BOTTOM - 12,
          px: 0.75,
          borderRadius: "22px",
          bgcolor: "rgba(var(--mui-palette-background-paperChannel) / 0.9)",
          backdropFilter: "saturate(1.4) blur(16px)",
          border: 1,
          borderColor: "divider",
          boxShadow: "0 18px 40px -18px rgba(40,22,10,.45)",
          justifyContent: "space-around",
          alignItems: "center",
        }}
      >
        {mobileNav.map((n) => {
          const active = isActive(path, n.href, nav);
          return (
            <Box
              key={n.href}
              component={Link}
              href={n.href}
              aria-current={active ? "page" : undefined}
              sx={{ flex: 1, minHeight: 52, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0.25, textDecoration: "none", color: active ? "text.primary" : "text.secondary", position: "relative" }}
            >
              {active && (
                <Box component={motion.span} layoutId="bottom-active" transition={{ type: "spring", stiffness: 420, damping: 34 }} sx={{ position: "absolute", top: 4, width: 44, height: 28, borderRadius: 100, bgcolor: "primaryContainer.main" }} />
              )}
              <n.icon sx={{ fontSize: 22, position: "relative", mt: "2px", color: active ? "primaryContainer.contrastText" : "inherit" }} />
              <Typography sx={{ fontSize: 11, fontWeight: active ? 750 : 550, position: "relative", mt: 0.25 }}>{n.label}</Typography>
            </Box>
          );
        })}
        <Box
          component="button"
          type="button"
          onClick={() => setMore(true)}
          aria-label="All sections"
          sx={{ flex: 1, minHeight: 52, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0.25, border: 0, bgcolor: "transparent", color: "text.secondary", cursor: "pointer", font: "inherit" }}
        >
          <AppsRounded sx={{ fontSize: 22, mt: "2px" }} />
          <Typography sx={{ fontSize: 11, fontWeight: 550, mt: 0.25 }}>More</Typography>
        </Box>
      </Box>

      <Drawer
        anchor="bottom"
        open={more}
        onClose={() => setMore(false)}
        slotProps={{ paper: { sx: { borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: "86dvh", bgcolor: "background.default", pb: "calc(16px + env(safe-area-inset-bottom))" } } }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2.5, pt: 2, pb: 1 }}>
          <Wordmark />
          <IconButton onClick={() => setMore(false)} aria-label="Close">
            <CloseRounded />
          </IconButton>
        </Box>
        <Box sx={{ px: 1.5, pb: 1, overflowY: "auto" }}>
          <GroupedNav path={path} onNavigate={() => setMore(false)} />
        </Box>
      </Drawer>
    </Box>
  );
}
