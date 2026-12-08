"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import ReplayRounded from "@mui/icons-material/ReplayRounded";
import TimelapseRounded from "@mui/icons-material/TimelapseRounded";
import ListenButton from "@/components/ListenButton";
import { Eyebrow, Panel, Tag, Title } from "@/components/ui";
import type { Report } from "./types";

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Box>
      <Eyebrow color="text.secondary">{title}</Eyebrow>
      <Stack component="ul" spacing={0.75} sx={{ m: 0, mt: 0.75, pl: 2.25 }}>
        {items.map((x, i) => (
          <Typography component="li" key={i}>
            {x}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

export default function ReportCard({ report, turns, onAgain, onExit }: { report: Report; turns: number; onAgain: () => void; onExit: () => void }) {
  const used = report.phrases_used ?? [];
  const missed = report.phrases_missed ?? [];
  const g = report.goal_met;
  return (
    <Panel pad={3.5} sx={{ borderColor: "divider" }}>
      <Stack spacing={2.5}>
        <Box>
          <Eyebrow>Session report · {turns} {turns === 1 ? "turn" : "turns"}</Eyebrow>
          <Title variant="h3" component="h2" accent={g?.met ? "goal reached." : "almost there."}>
            {g ? (g.met ? "Well done," : "Good practice,") : "Nice work,"}
          </Title>
        </Box>

        {g && report.goal && (
          <Box sx={{ p: 2, borderRadius: "16px", bgcolor: g.met ? "sage.soft" : "surfaceContainer", border: 1, borderColor: g.met ? "transparent" : "divider" }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
              {g.met ? <CheckCircleRounded sx={{ color: "sage.main", mt: "2px" }} /> : <TimelapseRounded sx={{ color: "primary.main", mt: "2px" }} />}
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700 }}>{g.met ? "Goal met" : "Goal not met yet"}</Typography>
                <Typography className="serif" sx={{ fontSize: 17, lineHeight: 1.3, mt: 0.25 }}>
                  {report.goal}
                </Typography>
                {g.why && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                    {g.why}
                  </Typography>
                )}
                {g.estimated && (
                  <Typography variant="caption" color="text.disabled">
                    The tutor&apos;s judgement from your transcript, an estimate.
                  </Typography>
                )}
              </Box>
            </Stack>
          </Box>
        )}

        <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
          <List title="What went well" items={report.strengths} />
          <List title="Work on" items={report.focus_areas} />
        </Box>

        {(used.length > 0 || missed.length > 0) && (
          <Box>
            {missed.length > 0 && (
              <>
                <Eyebrow color="text.secondary">Phrases you could have used</Eyebrow>
                <Stack spacing={0.5} sx={{ mt: 0.75 }}>
                  {missed.map((p) => (
                    <Stack key={p} direction="row" spacing={0.5} sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", py: 0.25 }}>
                      <Typography sx={{ flex: 1, fontWeight: 550 }}>{p}</Typography>
                      <ListenButton text={p} compact label={`Listen: ${p}`} />
                    </Stack>
                  ))}
                </Stack>
              </>
            )}
            {used.length > 0 && (
              <Stack direction="row" useFlexGap spacing={0.75} sx={{ mt: 1.5, flexWrap: "wrap", alignItems: "center" }}>
                <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
                  You used:
                </Typography>
                {used.map((p) => (
                  <Tag key={p} tone="sage">
                    {p}
                  </Tag>
                ))}
              </Stack>
            )}
          </Box>
        )}

        {report.next_step && (
          <Typography>
            <b>Next:</b> {report.next_step}
          </Typography>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
          <Button variant="contained" startIcon={<ReplayRounded />} onClick={onAgain}>
            Try this scene again
          </Button>
          <Button variant="outlined" onClick={onExit}>
            Choose another scene
          </Button>
        </Stack>
      </Stack>
    </Panel>
  );
}
