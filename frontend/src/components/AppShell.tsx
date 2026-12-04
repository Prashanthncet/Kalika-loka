"use client";
import Link from "next/link";
import VoicePicker from "./VoicePicker";
import { usePathname } from "next/navigation";
import { useState } from "react";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import Fab from "@mui/material/Fab";
import TranslateOutlined from "@mui/icons-material/TranslateOutlined";
import { nav as allNav, type NavItem } from "./nav";

const RAIL = 280;
const BOTTOM = 80;

function isActive(path: string, href: string, all: NavItem[]) {
  if (path === href) return true;
  // prefix match unless a longer sibling matches better (e.g. /admin vs /admin/users)
  return path.startsWith(href + "/") && !all.some((n) => n.href.length > href.length && path.startsWith(n.href));
}

export default function AppShell({
  user,
  title,
  children,
}: {
  user: { name: string; guest: boolean };
  title: string;
  children: React.ReactNode;
}) {
  const nav = allNav;
  const mobileNav = allNav.filter((n) => n.mobile);
  const path = usePathname();
    const { mode, setMode } = useColorScheme();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex" }}>
      {/* Navigation drawer: tablet landscape and up */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: RAIL,
          flexShrink: 0,
          "& .MuiDrawer-paper": { width: RAIL, border: 0, bgcolor: "surfaceContainerLow", p: 1.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 2.5 }}>
          <SchoolOutlined color="primary" />
          <Typography variant="h5">{title}</Typography>
        </Box>
        <List component="nav" aria-label="Main">
          {nav.map((n) => {
            const active = isActive(path, n.href, nav);
            return (
              <ListItemButton
                key={n.href}
                component={Link}
                href={n.href}
                selected={active}
                aria-current={active ? "page" : undefined}
                sx={{
                  borderRadius: 100,
                  minHeight: 56,
                  mb: 0.5,
                  "&.Mui-selected": {
                    bgcolor: "secondaryContainer.main",
                    color: "secondaryContainer.contrastText",
                    "& .MuiListItemIcon-root": { color: "inherit" },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <n.icon />
                </ListItemIcon>
                <ListItemText primary={n.label} slotProps={{ primary: { sx: { fontWeight: 500 } } }} />
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: "background.default" }}>
          <Toolbar sx={{ gap: 1, pt: "env(safe-area-inset-top)" }}>
            <SchoolOutlined color="primary" sx={{ display: { md: "none" } }} />
            <Typography variant="h5" sx={{ flex: 1, display: { md: "none" } }} noWrap>
              {title}
            </Typography>
            <Box sx={{ flex: 1, display: { xs: "none", md: "block" } }} />
            <IconButton onClick={() => setMode(mode === "dark" ? "light" : "dark")} aria-label="Toggle light or dark theme">
              <DarkModeOutlined sx={{ ".dark &": { display: "none" } }} />
              <LightModeOutlined sx={{ display: "none", ".dark &": { display: "block" } }} />
            </IconButton>
            <VoicePicker />
            <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Account menu" aria-haspopup="menu">
              <Avatar
                sx={{ width: 32, height: 32, bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
              <MenuItem disabled sx={{ opacity: "1 !important", flexDirection: "column", alignItems: "flex-start" }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {user.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user.guest ? "Learning on this device" : ""}
                </Typography>
              </MenuItem>
              <MenuItem component={Link} href="/profile" onClick={() => setAnchor(null)}>Profile and data</MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flex: 1,
            width: "100%",
            maxWidth: 1200,
            mx: "auto",
            px: { xs: 2, sm: 3, lg: 5 },
            py: { xs: 2, md: 4 },
            pb: { xs: `calc(${BOTTOM}px + 88px + env(safe-area-inset-bottom))`, md: 4 },
          }}
        >
          {children}
        </Box>
      </Box>

      {/* M3 navigation bar: phones and portrait tablets */}
      <Box
        component="nav"
        aria-label="Main"
        sx={{
          display: { xs: "flex", md: "none" },
          position: "fixed",
          insetInline: 0,
          bottom: 0,
          zIndex: (t) => t.zIndex.appBar,
          bgcolor: "surfaceContainer",
          height: `calc(${BOTTOM}px + env(safe-area-inset-bottom))`,
          pb: "env(safe-area-inset-bottom)",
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
              sx={{
                flex: 1,
                maxWidth: 160,
                minHeight: 64,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 0.5,
                textDecoration: "none",
                color: active ? "text.primary" : "text.secondary",
              }}
            >
              <Box
                sx={{
                  width: 64,
                  height: 32,
                  borderRadius: 100,
                  display: "grid",
                  placeItems: "center",
                  bgcolor: active ? "secondaryContainer.main" : "transparent",
                  color: active ? "secondaryContainer.contrastText" : "inherit",
                  transition: "background-color 200ms",
                }}
              >
                <n.icon fontSize="small" />
              </Box>
              <Typography variant="caption" sx={{ fontWeight: active ? 700 : 500 }}>
                {n.label}
              </Typography>
            </Box>
          );
        })}
      </Box>
      <Fab
        component={Link}
        href="/translate"
        color="primary"
        aria-label="Translate Kannada to English"
        sx={{ display: { xs: "flex", md: "none" }, position: "fixed", right: 16, bottom: `calc(${BOTTOM}px + 16px + env(safe-area-inset-bottom))`, zIndex: (t) => t.zIndex.appBar }}
      >
        <TranslateOutlined />
      </Fab>
    </Box>
  );
}
