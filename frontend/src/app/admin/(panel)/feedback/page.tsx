"use client";
import { useState } from "react";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { Empty, ErrorRetry, LoadingBlock, PageHeader, Tag } from "@/components/ui";
import { label, useApi } from "@/lib/client";

type Res = { items: { id: string; kind: string; helpful?: boolean; comment?: string; ref?: string; createdAt: string }[] };
const KINDS = ["", "tutor", "translate", "speaking", "writing", "report"];

export default function Page() {
  const [kind, setKind] = useState("");
  const { data, error, loading, reload } = useApi<Res>(`/admin/feedback${kind ? `?kind=${kind}` : ""}`);
  return (
    <>
      <title>Feedback · Admin</title>
      <PageHeader eyebrow="Admin · Quality" title="Feedback" accent="and reports." subtitle="Thumbs on AI output and user reports. Target: 80% of sampled corrections rated helpful." />
      <ToggleButtonGroup exclusive value={kind} onChange={(_, v) => v !== null && setKind(v)} aria-label="Feedback type" sx={{ mb: 3 }}>
        {KINDS.map((k) => (
          <ToggleButton key={k || "all"} value={k}>
            {k ? label(k) : "All"}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {loading && !data && <LoadingBlock />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <>
          <TableContainer component={Paper} sx={{ bgcolor: "surfaceContainerLow", overflowX: "auto", border: 1, borderColor: "divider", borderRadius: "20px", boxShadow: "0 24px 48px -36px rgba(60,35,15,.35)", "& th": { fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "text.secondary", py: 1.75 }, "& td, & th": { borderColor: "divider" }, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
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
                    <TableCell>{f.helpful === undefined ? "—" : f.helpful ? <Tag tone="sage">Helpful</Tag> : <Tag tone="accent">Not helpful</Tag>}</TableCell>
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
