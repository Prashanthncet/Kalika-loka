"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import RecordVoiceOverRounded from "@mui/icons-material/RecordVoiceOverRounded";
import TuneRounded from "@mui/icons-material/TuneRounded";
import { STAGE_ACCENT, STAGE_MUTED } from "./Stage";
import { NATIVE_NAME, type Native } from "./native";

const LANGS = ["kn", "te"] as const;

/**
 * "Explain in Kannada / Telugu": one tap and Ms. Kavya re-explains the current scene in that language,
 * mixing in the English words students really use, and says it aloud. The student's own language comes first.
 * The tune button opens the teacher's voice settings.
 */
export default function ExplainBar({ native, busy, active, disabled, onExplain, onVoice }: { native: Native; busy: boolean; active: Native | null; disabled?: boolean; onExplain: (lang: "kn" | "te") => void; onVoice: () => void }) {
  const order = native === "te" ? [...LANGS].reverse() : [...LANGS];
  return (
    <Box sx={{ mt: 1.25, px: { xs: 0.5, md: 1 } }}>
      <Typography sx={{ fontSize: 13, fontWeight: 650, color: STAGE_MUTED, mb: 0.75 }}>Did not understand? Let Ms. Kavya explain this part:</Typography>
      <Box role="group" aria-label="Explain this part in your language" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        {order.map((l, i) => {
          const mine = i === 0;
          const working = busy && active === l;
          return (
            <Button
              key={l}
              onClick={() => onExplain(l)}
              disabled={busy || disabled}
              startIcon={working ? <CircularProgress size={18} color="inherit" /> : <RecordVoiceOverRounded />}
              sx={{
                minHeight: 44,
                px: 2,
                borderRadius: 999,
                textTransform: "none",
                fontWeight: 750,
                fontSize: 15,
                color: mine ? "#2a170c" : STAGE_ACCENT,
                bgcolor: mine ? STAGE_ACCENT : "transparent",
                border: `1.5px solid ${STAGE_ACCENT}`,
                "&:hover": { bgcolor: mine ? "#eba878" : "rgba(255,255,255,.08)" },
                "&.Mui-disabled": { opacity: 0.55, color: mine ? "#2a170c" : STAGE_ACCENT },
              }}
            >
              <span>
                {working ? "Explaining" : "Explain in"}{" "}
                <span lang={l} className={l}>
                  {NATIVE_NAME[l].native}
                </span>
              </span>
            </Button>
          );
        })}
        <Tooltip title="Teacher's voice">
          <IconButton aria-label="Teacher's voice settings" onClick={onVoice} sx={{ width: 44, height: 44, color: STAGE_ACCENT, border: "1.5px solid rgba(255,255,255,.18)" }}>
            <TuneRounded />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
