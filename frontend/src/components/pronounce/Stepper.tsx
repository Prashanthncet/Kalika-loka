"use client";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";

/** Previous / "n of m" / Next row shared by the drills. */
export default function Stepper({ idx, total, onGo, nextLabel = "Next" }: { idx: number; total: number; onGo: (i: number) => void; nextLabel?: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
      <Button startIcon={<ArrowBackRounded />} disabled={idx === 0} onClick={() => onGo(idx - 1)}>
        Back
      </Button>
      <Typography variant="body2" color="text.secondary">
        {idx + 1} of {total}
      </Typography>
      <Button variant="contained" endIcon={<ArrowForwardRounded />} disabled={idx >= total - 1} onClick={() => onGo(idx + 1)}>
        {nextLabel}
      </Button>
    </Stack>
  );
}
