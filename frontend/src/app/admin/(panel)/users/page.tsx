"use client";
import { useState } from "react";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { Empty, ErrorRetry, LoadingBlock, PageHeader, Tag } from "@/components/ui";
import { label, useApi } from "@/lib/client";

type Res = { page: number; pages: number; total: number; items: { id: string; name: string; email: string; role: string; level: string; goal: string; createdAt: string }[] };

export default function Page() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Res>(`/admin/users?page=${page}`);
  return (
    <>
      <title>Users · Admin</title>
      <PageHeader eyebrow="Admin · People" title="Users" accent="and learners." subtitle={data ? `${data.total} total, guests included.` : undefined} />
      {loading && !data && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={2}>
          <TableContainer component={Paper} sx={{ bgcolor: "surfaceContainerLow", overflowX: "auto", border: 1, borderColor: "divider", borderRadius: "20px", boxShadow: "0 24px 48px -36px rgba(60,35,15,.35)", "& th": { fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "text.secondary", py: 1.75 }, "& td, & th": { borderColor: "divider" }, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
            <Table size="small" sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Level</TableCell>
                  <TableCell>Goal</TableCell>
                  <TableCell>Joined</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell sx={{ fontWeight: 650 }}>{u.name}</TableCell>
                    <TableCell>{u.email || "Guest learner"}</TableCell>
                    <TableCell><Tag tone={u.role === "admin" ? "accent" : "line"}>{u.role}</Tag></TableCell>
                    <TableCell>{label(u.level)}</TableCell>
                    <TableCell>{label(u.goal)}</TableCell>
                    <TableCell>{new Date(u.createdAt).toLocaleDateString("en-IN")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {data.items.length === 0 && <Empty>No users yet.</Empty>}
          {data.pages > 1 && <Pagination count={data.pages} page={page} onChange={(_, p) => setPage(p)} sx={{ alignSelf: "center" }} />}
        </Stack>
      )}
    </>
  );
}
