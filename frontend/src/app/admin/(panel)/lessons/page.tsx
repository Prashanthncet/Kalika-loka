"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import { Empty, ErrorRetry, LoadingBlock, PageHeader, Tag } from "@/components/ui";
import { api, ApiError, label, useApi } from "@/lib/client";
import { LEVELS } from "@/lib/levels";

type Res = { items: { id: string; slug: string; title: string; level: string; topic: string; order: number; published: boolean; questions: number }[] };

export default function Page() {
  const router = useRouter();
  const { data, error, loading, reload } = useApi<Res>("/admin/lessons");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ slug: "", title: "", level: "beginner", topic: "", explanation: "" });
  const [err, setErr] = useState<ApiError | null>(null);

  async function create() {
    setErr(null);
    try {
      const r = await api<{ id: string }>("/admin/lessons", { method: "POST", json: { ...f, published: false, order: (data?.items.length ?? 0) + 1 } });
      router.push(`/admin/lessons/${r.id}`);
    } catch (e) {
      setErr(e as ApiError);
    }
  }

  return (
    <>
      <title>Lessons · Admin</title>
      <PageHeader eyebrow="Admin · Content" title="Lessons" accent="and drafts." subtitle="New lessons start as drafts. Publish when an educator has reviewed them." action={<Button variant="contained" onClick={() => setOpen(true)}>New lesson</Button>} />
      {loading && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <>
          <TableContainer component={Paper} sx={{ bgcolor: "surfaceContainerLow", overflowX: "auto", border: 1, borderColor: "divider", borderRadius: "20px", boxShadow: "0 24px 48px -36px rgba(60,35,15,.35)", "& th": { fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "text.secondary", py: 1.75 }, "& td, & th": { borderColor: "divider" }, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
            <Table size="small" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Level</TableCell>
                  <TableCell>Topic</TableCell>
                  <TableCell align="right">Questions</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((l) => (
                  <TableRow key={l.id} hover>
                    <TableCell><Button component={Link} href={`/admin/lessons/${l.id}`} color="inherit" sx={{ textAlign: "left", fontWeight: 700, px: 1, ml: -1, "&:hover": { color: "primary.main", bgcolor: "transparent" } }}>{l.title}</Button></TableCell>
                    <TableCell>{label(l.level)}</TableCell>
                    <TableCell>{l.topic}</TableCell>
                    <TableCell align="right">{l.questions}</TableCell>
                    <TableCell><Tag tone={l.published ? "sage" : "line"}>{l.published ? "Published" : "Draft"}</Tag></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {data.items.length === 0 && <Empty>No lessons yet.</Empty>}
        </>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>New lesson</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {err && <ErrorRetry error={err} />}
            <TextField label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <TextField label="Slug (lowercase, dashes)" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
            <TextField select label="Level" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>
              {LEVELS.map((l) => <MenuItem key={l} value={l}>{label(l)}</MenuItem>)}
            </TextField>
            <TextField label="Topic" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} />
            <TextField label="Explanation" value={f.explanation} onChange={(e) => setF({ ...f, explanation: e.target.value })} multiline minRows={4} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={create} disabled={!f.title || !f.slug || !f.topic || !f.explanation}>Create draft</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
