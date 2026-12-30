"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ListItemIcon from "@mui/material/ListItemIcon";
import { motion } from "motion/react";
import VoicePicker from "./VoicePicker";
import { mobileNav, nav, navGroups, parentOf, sectionFor, type NavItem } from "./nav";
import NavBar, { NAV_BAR_HEIGHT } from "./mobile/NavBar";
import MoreSheet from "./mobile/MoreSheet";
import WakingNotice from "./WakingNotice";

const RAIL = 264;

function isActive(path: string, href: string, all: NavItem[]) {
  if (path === href) return true;
  // prefix match unless a longer sibling matches better
  return path.startsWith(href + "/") && !all.some((n) => n.href.length > href.length && path.startsWith(n.href));
}

/** Wordmark: "Akshara Loka" with the Kannada name underneath. */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <Box component={Link} href="/dashboard" aria-label="Akshara Loka home" sx={{ textDecoration: "none", color: "text.primary", display: "flex", alignItems: "center", gap: 1.25 }}>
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
          A
        </Box>
      </Box>
      <Box sx={{ lineHeight: 1 }}>
        <Typography sx={{ fontWeight: 800, letterSpacing: "-0.04em", fontSize: 18, lineHeight: 1 }}>
          Akshara<Box component="span" className="serif" sx={{ color: "primary.main", fontSize: 20, ml: 0.4 }}>Loka</Box>
        </Typography>
        {!compact && (
          <Typography lang="kn" className="kn" sx={{ fontSize: 11.5, color: "text.secondary", mt: 0.4, letterSpacing: "0.02em" }}>
            ಅಕ್ಷರ ಲೋಕ · world of letters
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

function GroupedNav({ path, groups = navGroups, onNavigate }: { path: string; groups?: typeof navGroups; onNavigate?: () => void }) {
  return (
    <Box component="nav" aria-label="Main" sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}>
      {groups.map((g) => (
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

/** Shown when a learner opens a section the admin has turned off. */
function SectionOff({ label }: { label?: string }) {
  return (
    <Box sx={{ minHeight: "52dvh", display: "grid", placeItems: "center", textAlign: "center", px: 2 }}>
      <Box sx={{ maxWidth: 420 }}>
        <Typography className="serif" sx={{ fontSize: 56, lineHeight: 1, color: "primary.main" }}>
          ✦
        </Typography>
        <Typography component="h1" sx={{ mt: 2, fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em" }}>
          {label ?? "This section"} is turned off
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Your teacher has paused this part for now. Please try it again later.
        </Typography>
        <Box
          component={Link}
          href="/dashboard"
          sx={{ display: "inline-flex", alignItems: "center", mt: 3, px: 2.5, height: 44, borderRadius: "999px", bgcolor: "ink", color: "background.default", textDecoration: "none", fontWeight: 650 }}
        >
          Back to Home
        </Box>
      </Box>
    </Box>
  );
}

export default function AppShell({ user, disabled, children }: { user: { name: string; guest: boolean }; disabled?: string[]; title?: string; children: React.ReactNode }) {
  const path = usePathname();
  const { mode: picked, systemMode, setMode } = useColorScheme();
  const mode = picked === "system" ? systemMode : picked; // what is on screen right now
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [more, setMore] = useState(false);
  // Sections the admin has turned off: hidden from every menu and blocked if opened directly.
  const off = new Set(disabled ?? []);
  const visibleGroups = off.size ? navGroups.map((g) => ({ ...g, items: g.items.filter((n) => !off.has(n.href)) })).filter((g) => g.items.length) : navGroups;
  const current = nav.find((n) => isActive(path, n.href, nav));
  // phones: home shows the wordmark, inner pages a back arrow to the logical parent + the section title
  const home = path === "/dashboard";
  const section = sectionFor(path);
  const blocked = !!section && off.has(section.href);
  const phoneTitle = section?.label ?? (path.startsWith("/onboarding") ? "Welcome" : "Akshara Loka");
  const barItems = mobileNav.filter((n) => !off.has(n.href)).map((n) => ({ key: n.href, label: n.label, icon: n.icon, iconActive: n.iconActive, href: n.href, active: isActive(path, n.href, nav) }));
  const onBar = barItems.some((b) => b.active);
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
          <GroupedNav path={path} groups={visibleGroups} />
        </Box>
        <Box sx={{ m: 1.5, p: 2, borderRadius: "16px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", ".dark &": { bgcolor: "espresso", color: "#f4eee4" }, position: "relative", overflow: "hidden", "@media (max-height: 980px)": { display: "none" } }}>
          <Box aria-hidden sx={{ position: "absolute", right: -30, top: -30, width: 110, height: 110, borderRadius: "50%", bgcolor: "rgba(226,147,88,.25)", filter: "blur(18px)" }} />
          <Typography className="serif" sx={{ fontSize: 20, lineHeight: 1.1, position: "relative" }}>
            Runs fully offline
          </Typography>
          <Typography sx={{ fontSize: 12.5, opacity: 0.75, mt: 0.75, position: "relative" }}>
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
            // phones: M3 top app bar (4px edge on inner pages so the back arrow sits on the 16px keyline)
            pl: { xs: home ? 2 : 0.5, sm: home ? 3 : 1.5, md: 3, lg: 5 },
            pr: { xs: 0.5, sm: 1.5, md: 3, lg: 5 },
            pt: "env(safe-area-inset-top)",
            minHeight: 64,
            bgcolor: { xs: scrolled ? "surfaceContainer" : "transparent", md: scrolled ? "rgba(var(--mui-palette-background-defaultChannel) / 0.82)" : "transparent" },
            backdropFilter: { xs: "none", md: scrolled ? "saturate(1.4) blur(14px)" : "none" },
            borderBottom: { xs: 0, md: 1 },
            borderColor: { md: scrolled ? "divider" : "transparent" },
            boxShadow: { xs: scrolled ? "0 6px 16px -14px rgba(40,22,10,.4)" : "none", md: "none" },
            transition: "background-color 200ms, border-color 200ms, box-shadow 200ms",
          }}
        >
          <Box sx={{ display: { xs: "flex", md: "none" }, flex: 1, minWidth: 0, alignItems: "center", gap: 0.5 }}>
            {home ? (
              <Wordmark compact />
            ) : (
              <>
                <IconButton component={Link} href={parentOf(path)} aria-label="Back" sx={{ width: 48, height: 48 }}>
                  <ArrowBackRounded />
                </IconButton>
                <Typography component="p" noWrap sx={{ fontSize: 22, lineHeight: "28px", fontWeight: 700, letterSpacing: "-0.02em", minWidth: 0 }}>
                  {phoneTitle}
                </Typography>
              </>
            )}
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
            <IconButton onClick={() => setMode(mode === "dark" ? "light" : "dark")} aria-label="Toggle light or dark theme" sx={{ display: { xs: "none", md: "inline-flex" } }}>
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
            {/* phones keep the theme switch in this overflow menu so the top bar has room for the title */}
            <MenuItem
              onClick={() => {
                setMode(mode === "dark" ? "light" : "dark");
                setAnchor(null);
              }}
              sx={{ display: { md: "none" } }}
            >
              <ListItemIcon>
                <DarkModeOutlined fontSize="small" sx={{ ".dark &": { display: "none" } }} />
                <LightModeOutlined fontSize="small" sx={{ display: "none", ".dark &": { display: "block" } }} />
              </ListItemIcon>
              {mode === "dark" ? "Light mode" : "Dark mode"}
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
            pb: { xs: `calc(${NAV_BAR_HEIGHT} + 32px)`, md: 8 },
          }}
        >
          {blocked ? <SectionOff label={section?.label} /> : children}
        </Box>
      </Box>

      {/* Material 3 navigation bar + "More" bottom sheet: phones and portrait tablets */}
      <NavBar items={barItems} moreActive={!onBar} moreOpen={more} onMore={() => setMore(true)} />
      <WakingNotice />
      <MoreSheet open={more} onOpen={() => setMore(true)} onClose={() => setMore(false)} path={path} disabled={disabled} />
    </Box>
  );
}
