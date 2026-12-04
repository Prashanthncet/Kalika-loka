"use client";
import { useState } from "react";
import Chip from "@mui/material/Chip";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { Empty, ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { label, useApi } from "@/lib/client";

type Res = { page: number; pages: number; total: number; items: { id: string; name: string; email: string; role: string; level: string; goal: string; createdAt: string }[] };

export default function Page() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Res>(`/admin/users?page=${page}`);
  return (
    <>
      <title>Users · Admin</title>
      <PageHeader title="Users" subtitle={data ? `${data.total} total` : undefined} />
      {loading && !data && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={2}>
          <TableContainer component={Paper} sx={{ bgcolor: "surfaceContainerLow", overflowX: "auto" }}>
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
                    <TableCell>{u.name}</TableCell>
                    <TableCell>{u.email || "Guest learner"}</TableCell>
                    <TableCell><Chip size="small" label={u.role} color={u.role === "admin" ? "primary" : "default"} /></TableCell>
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
