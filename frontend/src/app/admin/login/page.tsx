"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { AdminMark } from "@/components/AdminShell";
import { Eyebrow, Title } from "@/components/ui";
import { api } from "@/lib/client";

export default function Page() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/admin/auth/login", { method: "POST", json: Object.fromEntries(new FormData(e.currentTarget)) });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.1fr 1fr" } }}>
      <title>Sign in · Admin</title>
      {/* Editorial side panel (desktop) */}
      <Box sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column", justifyContent: "space-between", m: 2, p: 6, borderRadius: "28px", bgcolor: "espresso", color: "#f4eee4", position: "relative", overflow: "hidden" }}>
        <Box aria-hidden className="serif" sx={{ position: "absolute", right: -20, bottom: -90, fontSize: 380, lineHeight: 1, color: "rgba(226,147,88,.12)", userSelect: "none" }}>
          A
        </Box>
        <Typography variant="overline" sx={{ color: "#e29358" }}>
          Akshara Loka · ಅಕ್ಷರ ಲೋಕ
        </Typography>
        <Box sx={{ position: "relative" }}>
          <Typography sx={{ fontSize: "clamp(2.6rem, 1.6rem + 2.6vw, 4rem)", fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 0.98 }}>
            Lessons, learners and{" "}
            <Box component="span" className="serif" sx={{ color: "#e29358", fontWeight: 400 }}>
              the AI behind them.
            </Box>
          </Typography>
          <Typography sx={{ mt: 2.5, maxWidth: 420, color: "#cdbdaa" }}>Publish content, watch provider health and switch expensive features off for everyone in one place.</Typography>
        </Box>
      </Box>

      <Box sx={{ display: "grid", placeItems: "center", p: { xs: 2.5, sm: 4 } }}>
        <Stack component={motion.form} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} onSubmit={submit} spacing={3} sx={{ width: "100%", maxWidth: 400 }}>
          <AdminMark />
          <Box>
            <Eyebrow>Staff only</Eyebrow>
            <Title variant="h2" component="h1" accent="sign in." sx={{ mt: 1 }}>
              Admin
            </Title>
          </Box>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField name="username" type="text" label="Username" autoComplete="username" autoFocus required />
          <TextField name="password" type="password" label="Password" autoComplete="current-password" required />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? "Please wait…" : "Sign in"}
          </Button>
          <Typography variant="caption" color="text.disabled">
            Students never need to sign in; this page is for teachers and administrators.
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}
