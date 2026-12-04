"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import AdminPanelSettingsOutlined from "@mui/icons-material/AdminPanelSettingsOutlined";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import ForumOutlined from "@mui/icons-material/ForumOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import MenuIcon from "@mui/icons-material/Menu";
import MonitorHeartOutlined from "@mui/icons-material/MonitorHeartOutlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";

const WIDTH = 260;
const items = [
  { label: "Overview", href: "/admin", icon: DashboardOutlined },
  { label: "Lessons", href: "/admin/lessons", icon: SchoolOutlined },
  { label: "Scenarios", href: "/admin/scenarios", icon: RecordVoiceOverOutlined },
  { label: "Users", href: "/admin/users", icon: PeopleOutlined },
  { label: "Providers", href: "/admin/providers", icon: MonitorHeartOutlined },
  { label: "Feedback", href: "/admin/feedback", icon: ForumOutlined },
];

export default function AdminShell({ user, children }: { user: { name: string; email: string }; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { mode, setMode } = useColorScheme();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/v1/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const list = (
    <List component="nav" aria-label="Admin" sx={{ p: 1.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 2 }}>
        <AdminPanelSettingsOutlined color="primary" />
        <Typography variant="h5">Admin</Typography>
      </Box>
      {items.map((n) => {
        const active = n.href === "/admin" ? path === "/admin" : path === n.href || path.startsWith(n.href + "/");
        return (
          <ListItemButton
            key={n.href}
            component={Link}
            href={n.href}
            selected={active}
            aria-current={active ? "page" : undefined}
            onClick={() => setOpen(false)}
            sx={{ borderRadius: 100, minHeight: 52, mb: 0.5, "&.Mui-selected": { bgcolor: "secondaryContainer.main", color: "secondaryContainer.contrastText", "& .MuiListItemIcon-root": { color: "inherit" } } }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <n.icon />
            </ListItemIcon>
            <ListItemText primary={n.label} />
          </ListItemButton>
        );
      })}
    </List>
  );

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex" }}>
      <Drawer variant="permanent" sx={{ display: { xs: "none", md: "block" }, width: WIDTH, flexShrink: 0, "& .MuiDrawer-paper": { width: WIDTH, border: 0, bgcolor: "surfaceContainerLow" } }}>
        {list}
      </Drawer>
      <Drawer open={open} onClose={() => setOpen(false)} sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: WIDTH, bgcolor: "surfaceContainerLow" } }}>
        {list}
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: "background.default" }}>
          <Toolbar sx={{ gap: 1 }}>
            <IconButton onClick={() => setOpen(true)} aria-label="Open menu" sx={{ display: { md: "none" } }}>
              <MenuIcon />
            </IconButton>
            <Box sx={{ flex: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
              {user.email}
            </Typography>
            <IconButton onClick={() => setMode(mode === "dark" ? "light" : "dark")} aria-label="Toggle light or dark theme">
              <DarkModeOutlined sx={{ ".dark &": { display: "none" } }} />
              <LightModeOutlined sx={{ display: "none", ".dark &": { display: "block" } }} />
            </IconButton>
            <Button onClick={logout}>Sign out</Button>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ flex: 1, width: "100%", maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 3, lg: 5 }, py: { xs: 2, md: 4 } }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
