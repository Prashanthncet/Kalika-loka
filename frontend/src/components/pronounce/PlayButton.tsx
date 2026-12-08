"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import GraphicEqRounded from "@mui/icons-material/GraphicEqRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import { hasSynthesis, sayAt, stopSpeaking } from "./speech";

/** Big friendly play button. `getText` decides the text at press time (e.g. a random word in a listening quiz). `rate` is controlled so a page can share the speed between drills. */
export function PlayButton({ text, getText, rate = 1, size = 88, label = "Play", onDone }: { text?: string; getText?: () => string; rate?: number; size?: number; label?: string; onDone?: () => void }) {
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => () => void stopSpeaking(), []);
  const supported = typeof window === "undefined" || hasSynthesis();
  function play() {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(sayAt(getText?.() ?? text ?? "", rate, () => {
      setPlaying(false);
      onDone?.();
    }));
  }
  return (
    <Stack spacing={1} sx={{ alignItems: "center" }}>
      <ButtonBase
        onClick={play}
        disabled={!supported}
        aria-label={playing ? "Stop" : label}
        sx={{
          transition: "transform 120ms",
          "&:active": { transform: reduce ? "none" : "scale(0.94)" },
          width: size,
          height: size,
          borderRadius: "50%",
          bgcolor: "primary.main",
          color: "primary.contrastText",
          boxShadow: "0 18px 40px -18px rgba(180,95,43,.8)",
          position: "relative",
          "&:hover": { filter: "brightness(1.06)" },
          "&.Mui-disabled": { opacity: 0.4 },
        }}
      >
        {playing && !reduce && (
          <Box component={motion.span} initial={{ scale: 1, opacity: 0.5 }} animate={{ scale: 1.45, opacity: 0 }} transition={{ duration: 1.2, repeat: Infinity }} sx={{ position: "absolute", inset: 0, borderRadius: "50%", border: 3, borderColor: "primary.main" }} />
        )}
        {playing ? <GraphicEqRounded sx={{ fontSize: size * 0.45 }} /> : <PlayArrowRounded sx={{ fontSize: size * 0.55 }} />}
      </ButtonBase>
      <Typography variant="caption" color="text.secondary">
        {supported ? (playing ? "Playing… tap to stop" : label) : "This browser cannot speak text aloud."}
      </Typography>
    </Stack>
  );
}

export function SpeedToggle({ rate, onChange }: { rate: number; onChange: (r: number) => void }) {
  return (
    <ToggleButtonGroup size="small" exclusive value={rate} onChange={(_, v) => v && onChange(v)} aria-label="Speed">
      <ToggleButton value={0.8} sx={{ px: 1.75, minHeight: 40 }}>
        Slow 0.8×
      </ToggleButton>
      <ToggleButton value={1} sx={{ px: 1.75, minHeight: 40 }}>
        Normal 1×
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
