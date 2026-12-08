"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Empty, ErrorRetry, LoadingBlock, PageHeader, Tag } from "@/components/ui";
import { api, ApiError, label, useApi } from "@/lib/client";
import { LEVELS } from "@/lib/levels";

type S = { id?: string; slug: string; title: string; level: string; description: string; persona: string; opening: string; published: boolean };
const blank: S = { slug: "", title: "", level: "beginner", description: "", persona: "", opening: "", published: true };

export default function Page() {
  const { data, error, loading, reload } = useApi<{ items: (S & { id: string })[] }>("/admin/scenarios");
  const [s, setS] = useState<S | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);

  async function save() {
    if (!s) return;
    setErr(null);
    const { id, ...body } = s;
    try {
      if (id) await api(`/admin/scenarios/${id}`, { method: "PUT", json: body });
      else await api("/admin/scenarios", { method: "POST", json: body });
      setS(null);
      reload();
    } catch (e) {
      setErr(e as ApiError);
    }
  }
  async function del(id: string) {
    if (!confirm("Delete this scenario?")) return;
    await api(`/admin/scenarios/${id}`, { method: "DELETE" });
    reload();
  }

  return (
    <>
      <title>Scenarios · Admin</title>
      <PageHeader eyebrow="Admin · Role-play" title="Speaking" accent="scenarios." subtitle="The persona controls how the AI partner behaves; the opening line is the first question." action={<Button variant="contained" onClick={() => setS({ ...blank })}>New scenario</Button>} />
      {loading && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data?.items.length === 0 && <Empty>No scenarios yet.</Empty>}
      <Stack spacing={1.5}>
        {data?.items.map((x) => (
          <Card key={x.id} sx={{ p: 2.5 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                  <Tag>{label(x.level)}</Tag>
                  {!x.published && <Tag tone="accent">Draft</Tag>}
                </Stack>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 750, letterSpacing: "-0.02em" }}>{x.title}</Typography>
                <Typography className="serif" color="text.secondary" sx={{ overflowWrap: "anywhere", fontSize: 17 }}>“{x.opening}”</Typography>
              </Box>
              <Stack direction="row" spacing={1} sx={{ alignSelf: { sm: "flex-start" } }}>
                <Button size="small" onClick={() => setS(x)}>Edit</Button>
                <Button size="small" color="error" onClick={() => del(x.id)}>Delete</Button>
              </Stack>
            </Stack>
          </Card>
        ))}
      </Stack>
      <Dialog open={!!s} onClose={() => setS(null)} fullWidth maxWidth="sm">
        <DialogTitle>{s?.id ? "Edit scenario" : "New scenario"}</DialogTitle>
        {s && (
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {err && <ErrorRetry error={err} />}
              <TextField label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
              <TextField label="Slug" value={s.slug} onChange={(e) => setS({ ...s, slug: e.target.value })} disabled={!!s.id} />
              <TextField select label="Level" value={s.level} onChange={(e) => setS({ ...s, level: e.target.value })}>
                {LEVELS.map((x) => <MenuItem key={x} value={x}>{label(x)}</MenuItem>)}
              </TextField>
              <TextField label="Description" value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} />
              <TextField label="AI persona (who the AI plays)" value={s.persona} onChange={(e) => setS({ ...s, persona: e.target.value })} multiline minRows={2} />
              <TextField label="Opening question" value={s.opening} onChange={(e) => setS({ ...s, opening: e.target.value })} multiline minRows={2} />
              <FormControlLabel control={<Switch checked={s.published} onChange={(e) => setS({ ...s, published: e.target.checked })} />} label="Published" />
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setS(null)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={!s?.title || !s?.slug || !s?.persona || !s?.opening}>Save</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
