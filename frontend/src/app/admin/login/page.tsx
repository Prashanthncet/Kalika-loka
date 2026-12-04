"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AdminPanelSettingsOutlined from "@mui/icons-material/AdminPanelSettingsOutlined";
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
    <Box sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", p: { xs: 2, sm: 3 } }}>
      <title>Sign in · Admin</title>
      <Card sx={{ width: "100%", maxWidth: 420, p: { xs: 3, sm: 5 }, borderRadius: 7 }}>
        <Stack spacing={3} component="form" onSubmit={submit}>
          <Stack spacing={1}>
            <AdminPanelSettingsOutlined color="primary" fontSize="large" />
            <Typography variant="h3" component="h1">
              Admin sign in
            </Typography>
          </Stack>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField name="email" type="email" label="Email" autoComplete="username" required />
          <TextField name="password" type="password" label="Password" autoComplete="current-password" required />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? "Please wait…" : "Sign in"}
          </Button>
        </Stack>
      </Card>
    </Box>
  );
}
