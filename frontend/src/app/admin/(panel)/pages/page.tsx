"use client";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel, Tag, Title } from "@/components/ui";
import { api, useApi } from "@/lib/client";

type Page = { href: string; label: string; group: string; enabled: boolean };

export default function Page() {
  const pages = useApi<{ pages: Page[] }>("/admin/pages");

  async function toggle(href: string, enabled: boolean) {
    pages.setData(await api("/admin/pages", { method: "PUT", json: { href, enabled } }));
  }

  const items = pages.data?.pages ?? [];
  const off = items.filter((p) => !p.enabled).length;
  const groups = [...new Set(items.map((p) => p.group))];

  return (
    <>
      <title>Pages · Admin</title>
      <PageHeader eyebrow="Admin · Pages" title="Student" accent="sections." subtitle="Turn any section on or off for every learner on this installation. Home stays on so learners always have a way back." />

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 2.5, justifyContent: "space-between", alignItems: { sm: "flex-end" } }}>
        <Box>
          <Eyebrow>Availability</Eyebrow>
          <Title variant="h3" component="h2" accent="on or off" sx={{ mt: 0.75 }}>
            Every section,
          </Title>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            A disabled section disappears from the menu and cannot be opened directly.
          </Typography>
        </Box>
        {pages.data && <Tag tone={off ? "accent" : "sage"}>{off ? `${off} turned off` : "All sections on"}</Tag>}
      </Stack>

      {pages.error && <ErrorRetry error={pages.error} onRetry={pages.reload} />}
      {pages.loading && !pages.data && <LoadingBlock rows={4} />}

      {pages.data && (
        <Stack spacing={3}>
          {groups.map((g) => (
            <Box key={g}>
              <Typography variant="overline" sx={{ display: "block", mb: 1, color: "text.disabled" }}>
                {g}
              </Typography>
              <Panel pad={1}>
                {items
                  .filter((p) => p.group === g)
                  .map((p, i) => (
                    <Box key={p.href} component="label" sx={{ display: "flex", alignItems: "center", gap: 2, px: { xs: 1.5, sm: 2 }, py: 1.75, cursor: "pointer", borderTop: i ? 1 : 0, borderColor: "divider" }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, letterSpacing: "-0.01em" }}>{p.label}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {p.href}
                        </Typography>
                      </Box>
                      <Typography className="serif" sx={{ fontSize: 16, color: p.enabled ? "sage.main" : "text.disabled", display: { xs: "none", sm: "block" } }}>
                        {p.enabled ? "on" : "off"}
                      </Typography>
                      <Switch checked={p.enabled} onChange={(e) => toggle(p.href, e.target.checked)} slotProps={{ input: { "aria-label": p.label } }} />
                    </Box>
                  ))}
              </Panel>
            </Box>
          ))}
        </Stack>
      )}
    </>
  );
}
