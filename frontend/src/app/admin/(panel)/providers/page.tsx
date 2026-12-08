"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Tag } from "@/components/ui";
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
      <PageHeader eyebrow="Admin · Health" title="Models and" accent="providers." subtitle="Live health checks. Setup commands are in docs/SETUP.md." action={<Button variant="outlined" onClick={reload}>Re-check</Button>} />
      {loading && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={2}>
          {data.status.map((p) => (
            <Card key={p.name} sx={{ p: 2.5 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, bgcolor: p.ok ? "sage.main" : "error.main", boxShadow: `0 0 0 4px ${p.ok ? "rgba(79,122,90,.15)" : "rgba(179,38,30,.15)"}` }} />
                  <Box>
                    <Typography variant="h5" component="h2" sx={{ fontWeight: 750 }}>{p.name}</Typography>
                    <Typography className="serif" color="text.secondary" sx={{ fontSize: 17 }}>{p.role}</Typography>
                  </Box>
                </Stack>
                <Tag tone={p.ok ? "sage" : "accent"} sx={{ alignSelf: { xs: "flex-start", sm: "center" } }}>{p.ok ? "Up" : "Down"}</Tag>
              </Stack>
              <Typography variant="body2" className="mono" color="text.secondary" sx={{ mt: 1.5, pt: 1.5, borderTop: 1, borderColor: "divider", overflowWrap: "anywhere", fontSize: 12.5 }}>{p.detail}</Typography>
            </Card>
          ))}
          <Box sx={{ pt: 3 }}><Eyebrow>Usage</Eyebrow><Typography variant="h3" component="h2" sx={{ mt: 0.5 }}>Last 24 <em>hours</em></Typography></Box>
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
