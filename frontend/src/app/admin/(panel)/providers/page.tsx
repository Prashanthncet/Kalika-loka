"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { useApi } from "@/lib/client";

type Res = {
  status: { name: string; role: string; ok: boolean; detail: string }[];
  usage24h: { provider: string; calls: number; errors: number; avgLatencyMs: number }[];
};

export default function Page() {
  const { data, error, loading, reload } = useApi<Res>("/admin/providers");
  return (
    <>
      <title>Providers · Admin</title>
      <PageHeader title="Model and provider status" subtitle="Live health checks. Setup commands are in docs/SETUP.md." action={<Button variant="tonal" onClick={reload}>Re-check</Button>} />
      {loading && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={2}>
          {data.status.map((p) => (
            <Card key={p.name} sx={{ p: 2.5 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                <Box>
                  <Typography variant="h5" component="h2">{p.name}</Typography>
                  <Typography color="text.secondary">{p.role}</Typography>
                </Box>
                <Chip color={p.ok ? "success" : "error"} label={p.ok ? "Up" : "Down"} sx={{ alignSelf: { xs: "flex-start", sm: "center" } }} />
              </Stack>
              <Typography variant="body2" sx={{ mt: 1, overflowWrap: "anywhere" }}>{p.detail}</Typography>
            </Card>
          ))}
          <Typography variant="h4" component="h2" sx={{ pt: 2 }}>Last 24 hours</Typography>
          {data.usage24h.length === 0 && <Typography color="text.secondary">No provider calls yet.</Typography>}
          {data.usage24h.map((u) => (
            <Card key={u.provider} sx={{ p: 2 }}>
              <Typography sx={{ fontWeight: 600 }}>{u.provider}</Typography>
              <Typography variant="body2" color="text.secondary">{u.calls} calls · {u.errors} errors · avg {u.avgLatencyMs} ms</Typography>
            </Card>
          ))}
        </Stack>
      )}
    </>
  );
}
