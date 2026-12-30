"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import ForumOutlined from "@mui/icons-material/ForumOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import MenuIcon from "@mui/icons-material/Menu";
import MonitorHeartOutlined from "@mui/icons-material/MonitorHeartOutlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import ToggleOnOutlined from "@mui/icons-material/ToggleOnOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";

const WIDTH = 256;
const items = [
  { label: "Overview", href: "/admin", icon: DashboardOutlined },
  { label: "Insights", href: "/admin/insights", icon: InsightsOutlined },
  { label: "Pages", href: "/admin/pages", icon: ToggleOnOutlined },
  { label: "Lessons", href: "/admin/lessons", icon: SchoolOutlined },
  { label: "Scenarios", href: "/admin/scenarios", icon: RecordVoiceOverOutlined },
  { label: "Users", href: "/admin/users", icon: PeopleOutlined },
  { label: "Providers", href: "/admin/providers", icon: MonitorHeartOutlined },
  { label: "Feedback", href: "/admin/feedback", icon: ForumOutlined },
];

/** Wordmark with an "Admin" marker, same family as the student app. */
export function AdminMark() {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
      <Box aria-hidden sx={{ width: 34, height: 34, borderRadius: "11px", display: "grid", placeItems: "center", bgcolor: "ink", color: "background.default", boxShadow: "inset 0 -3px 0 rgba(0,0,0,.25)" }}>
        <Box component="span" className="serif" sx={{ fontSize: 21, lineHeight: 1, mt: "1px" }}>
          A
        </Box>
      </Box>
      <Box sx={{ lineHeight: 1 }}>
        <Typography sx={{ fontWeight: 800, letterSpacing: "-0.04em", fontSize: 18, lineHeight: 1 }}>
          Akshara
          <Box component="span" className="serif" sx={{ color: "primary.main", fontSize: 20, ml: 0.4 }}>
            Loka
          </Box>
        </Typography>
        <Typography variant="overline" sx={{ display: "block", fontSize: 11, color: "text.secondary", mt: 0.25, lineHeight: 1.4 }}>
          Admin console
        </Typography>
      </Box>
    </Box>
  );
}

export default function AdminShell({ user, children }: { user: { name: string; username: string }; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { mode, setMode } = useColorScheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  async function logout() {
    await fetch("/api/v1/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const list = (layoutId: string) => (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ px: 2.5, pt: 3, pb: 2.5 }}>
        <AdminMark />
      </Box>
      <Box component="nav" aria-label="Admin" sx={{ px: 1.5, display: "flex", flexDirection: "column", gap: 0.25 }}>
        <Typography variant="overline" sx={{ display: "block", px: 1.5, mb: 0.5, color: "text.disabled" }}>
          Manage
        </Typography>
        {items.map((n) => {
          const active = n.href === "/admin" ? path === "/admin" : path === n.href || path.startsWith(n.href + "/");
          return (
            <Box
              key={n.href}
              component={Link}
              href={n.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
              sx={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 1.5,
                minHeight: 44,
                borderRadius: "12px",
                textDecoration: "none",
                color: active ? "background.default" : "text.secondary",
                fontWeight: 600,
                fontSize: 14.5,
                transition: "color 160ms, background-color 160ms",
                "&:hover": { color: active ? "background.default" : "text.primary", bgcolor: active ? undefined : "surfaceContainer" },
              }}
            >
              {active && <Box component={motion.span} layoutId={layoutId} transition={{ type: "spring", stiffness: 420, damping: 36 }} sx={{ position: "absolute", inset: 0, borderRadius: "12px", bgcolor: "ink", zIndex: 0 }} />}
              <n.icon sx={{ fontSize: 20, position: "relative", zIndex: 1 }} />
              <Box component="span" sx={{ position: "relative", zIndex: 1 }}>
                {n.label}
              </Box>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ flex: 1 }} />
      <Box sx={{ m: 1.5, p: 2, borderRadius: "16px", bgcolor: "surfaceContainer" }}>
        <Typography variant="body2" sx={{ fontWeight: 650 }} noWrap>
          {user.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap component="p">
          @{user.username}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex" }}>
      <Box component="aside" sx={{ display: { xs: "none", md: "block" }, width: WIDTH, flexShrink: 0, position: "sticky", top: 0, height: "100dvh", borderRight: 1, borderColor: "divider", bgcolor: "surfaceContainerLow" }}>
        {list("admin-rail")}
      </Box>
      <Drawer open={open} onClose={() => setOpen(false)} sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: WIDTH, bgcolor: "background.default" } }}>
        {list("admin-drawer")}
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Box
          component="header"
          sx={{
            position: "sticky",
            top: 0,
            zIndex: (t) => t.zIndex.appBar,
            display: "flex",
            alignItems: "center",
            gap: { xs: 0.25, sm: 1 },
            px: { xs: 0.5, sm: 3, lg: 5 },
            height: 64,
            bgcolor: scrolled ? "rgba(var(--mui-palette-background-defaultChannel) / 0.82)" : "transparent",
            backdropFilter: scrolled ? "saturate(1.4) blur(14px)" : "none",
            borderBottom: 1,
            borderColor: scrolled ? "divider" : "transparent",
            transition: "background-color 200ms, border-color 200ms",
          }}
        >
          <IconButton onClick={() => setOpen(true)} aria-label="Open menu" sx={{ display: { md: "none" } }}>
            <MenuIcon />
          </IconButton>
          <Box sx={{ display: { xs: "block", md: "none" } }}>
            <AdminMark />
          </Box>
          <Box sx={{ flex: 1 }} />
          <IconButton onClick={() => setMode(mode === "dark" ? "light" : "dark")} aria-label="Toggle light or dark theme">
            <DarkModeOutlined sx={{ ".dark &": { display: "none" } }} />
            <LightModeOutlined sx={{ display: "none", ".dark &": { display: "block" } }} />
          </IconButton>
          <Button onClick={logout} variant="outlined" size="small" startIcon={<LogoutRounded />} sx={{ display: { xs: "none", sm: "inline-flex" } }}>
            Sign out
          </Button>
          <IconButton onClick={logout} aria-label="Sign out" sx={{ display: { sm: "none" } }}>
            <LogoutRounded />
          </IconButton>
        </Box>
        <Box component="main" sx={{ flex: 1, width: "100%", maxWidth: 1240, mx: "auto", px: { xs: 2, sm: 3, lg: 5 }, py: { xs: 2, md: 3 }, pb: { xs: 6, md: 8 } }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
