"use client";
import { useState } from "react";
import Chip from "@mui/material/Chip";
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

type Res = { items: { id: string; kind: string; helpful?: boolean; comment?: string; ref?: string; createdAt: string }[] };
const KINDS = ["", "tutor", "translate", "speaking", "writing", "report"];

export default function Page() {
  const [kind, setKind] = useState("");
  const { data, error, loading, reload } = useApi<Res>(`/admin/feedback${kind ? `?kind=${kind}` : ""}`);
  return (
    <>
      <title>Feedback · Admin</title>
      <PageHeader title="Feedback and reports" subtitle="Thumbs on AI output and user reports. Target: 80% of sampled corrections rated helpful." />
      <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", mb: 2 }}>
        {KINDS.map((k) => (
          <Chip key={k || "all"} label={k ? label(k) : "All"} onClick={() => setKind(k)} color={kind === k ? "primary" : "default"} variant={kind === k ? "filled" : "outlined"} />
        ))}
      </Stack>
      {loading && !data && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <>
          <TableContainer component={Paper} sx={{ bgcolor: "surfaceContainerLow", overflowX: "auto" }}>
            <Table size="small" sx={{ minWidth: 560 }}>
              <TableHead>
                <TableRow>
                  <TableCell>When</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Rating</TableCell>
                  <TableCell>Comment</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>{new Date(f.createdAt).toLocaleString("en-IN")}</TableCell>
                    <TableCell>{label(f.kind)}</TableCell>
                    <TableCell>{f.helpful === undefined ? "—" : f.helpful ? "👍 Helpful" : "👎 Not helpful"}</TableCell>
                    <TableCell sx={{ overflowWrap: "anywhere" }}>{f.comment ?? ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {data.items.length === 0 && <Empty>Nothing here yet.</Empty>}
        </>
      )}
    </>
  );
}
