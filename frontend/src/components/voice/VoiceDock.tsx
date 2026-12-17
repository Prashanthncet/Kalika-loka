"use client";
import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CallEndRounded from "@mui/icons-material/CallEndRounded";
import KeyboardOutlined from "@mui/icons-material/KeyboardOutlined";
import MicRounded from "@mui/icons-material/MicRounded";
import MicConsent from "@/components/talk/MicConsent";
import VoiceOrb from "./VoiceOrb";
import { voiceCapable, type HandsFree } from "./useHandsFree";

export type VoiceMode = "voice" | "type";

/** Hands-free by default when this browser can use the microphone and it is not blocked; "Type instead" switches. */
export function useVoiceMode() {
  const [mode, setMode] = useState<VoiceMode>("voice");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capabilities are only known after mount
    if (!voiceCapable()) return setMode("type");
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((p) => p.state === "denied" && setMode("type"))
      .catch(() => {});
  }, []);
  return [mode, setMode] as const;
}

/**
 * The conversation's control dock, the same on Role-play and Talk: the big voice orb with its live status
 * line, a small End button and "Type instead". In typing mode it shows `typed` (the manual controls).
 * Sticks above the phone's bottom navigation.
 */
export default function VoiceDock({
  loop,
  mode,
  setMode,
  consented,
  onConsented,
  who,
  disabled,
  typed,
  footer,
  stickyTyped,
}: {
  loop: HandsFree;
  mode: VoiceMode;
  setMode: (m: VoiceMode) => void;
  consented: boolean;
  onConsented: () => void;
  who: string;
  disabled?: boolean;
  typed: React.ReactNode;
  footer?: React.ReactNode;
  stickyTyped?: boolean;
}) {
  const [ask, setAsk] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const { phase, on, heard, interim, error, notice } = loop;

  function tap() {
    if (!consented && !on) {
      if (phase === "speaking") loop.stop();
      return setAsk(true);
    }
    loop.tap();
  }

  function toTyping() {
    loop.stop();
    loop.clearError();
    setMode("type");
  }

  const status: string = {
    idle: notice ?? "Tap the mic and just talk",
    starting: "Opening the microphone…",
    listening: heard ? interim || "Listening… I'll send it when you pause" : (notice ?? "Listening… speak when you are ready"),
    transcribing: "Writing down your words…",
    thinking: `${who} is thinking…`,
    speaking: `${who} is speaking${on ? " · tap to interrupt" : ""}`,
  }[phase];

  const hint =
    phase === "idle"
      ? "Hands-free: I send your answer when you stop talking, then listen again."
      : phase === "listening"
        ? heard
          ? "Tap to send now"
          : "Tap to pause"
        : phase === "speaking"
          ? on
            ? "Tap to interrupt and answer"
            : "Tap to answer"
          : "Running on this computer, so a reply can take a little while.";

  const orbLabel = { idle: "Start talking hands-free", starting: "Stop", listening: heard ? "Send now" : "Pause listening", transcribing: "Stop hands-free", thinking: "Stop hands-free", speaking: "Interrupt and speak" }[phase];
  const voice = mode === "voice";
  const sticky = voice || stickyTyped;

  return (
    <Box
      sx={{
        position: sticky ? "sticky" : "relative",
        bottom: sticky ? { xs: "calc(84px + env(safe-area-inset-bottom))", md: 16 } : undefined,
        zIndex: 2,
        mx: { xs: -1, sm: 0 },
        px: { xs: 1.5, sm: 2.5 },
        pt: voice ? 1 : 2,
        pb: 1.5,
        borderRadius: "28px",
        bgcolor: "rgba(var(--mui-palette-background-paperChannel) / 0.88)",
        backdropFilter: "saturate(1.4) blur(14px)",
        border: 1,
        borderColor: "divider",
        boxShadow: "0 24px 50px -30px rgba(40,22,10,.45)",
      }}
    >
      {voice ? (
        <Stack sx={{ alignItems: "center" }}>
          <Typography
            role="status"
            aria-live="polite"
            className={heard && interim ? "serif" : undefined}
            sx={{
              minHeight: 26,
              mt: 1,
              textAlign: "center",
              px: 1,
              fontWeight: phase === "idle" ? 500 : 600,
              fontSize: heard && interim ? 19 : 15.5,
              lineHeight: 1.35,
              color: phase === "idle" && !notice ? "text.secondary" : "text.primary",
              overflowWrap: "anywhere",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {status}
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", width: "100%", maxWidth: 420, mt: { xs: -0.5, sm: 0 } }}>
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <Tooltip title="Type instead">
                <IconButton aria-label="Type instead" onClick={toTyping} sx={{ width: 52, height: 52, bgcolor: "surfaceContainer", "&:hover": { bgcolor: "surfaceContainerHigh" } }}>
                  <KeyboardOutlined />
                </IconButton>
              </Tooltip>
            </Box>
            <VoiceOrb phase={phase} level={loop.level} onClick={tap} label={orbLabel} disabled={disabled && !on} />
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              {on || phase !== "idle" ? (
                <Button variant="tonal" onClick={loop.stop} startIcon={<CallEndRounded sx={{ color: "error.main" }} />} sx={{ minHeight: 44, borderRadius: 100, px: 2 }} aria-label="End hands-free conversation">
                  End
                </Button>
              ) : (
                <Box sx={{ width: 52 }} />
              )}
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center", mt: { xs: -0.5, sm: 0 }, px: 1 }}>
            {hint}
          </Typography>
        </Stack>
      ) : (
        <Box>
          {typed}
          <Button size="small" startIcon={<MicRounded />} onClick={() => setMode("voice")} sx={{ mt: 1, ml: -0.5 }}>
            Talk hands-free
          </Button>
        </Box>
      )}

      {voice && error && (
        <Alert
          severity="warning"
          onClose={loop.clearError}
          sx={{ mt: 1.5 }}
          action={
            <Stack direction="row" spacing={0.5}>
              {error.retry && (
                <Button color="inherit" size="small" onClick={error.retry}>
                  Retry
                </Button>
              )}
              {error.typeInstead && (
                <Button color="inherit" size="small" onClick={toTyping}>
                  Type
                </Button>
              )}
            </Stack>
          }
        >
          {error.message}
        </Alert>
      )}
      {consentError && (
        <Alert severity="warning" onClose={() => setConsentError(null)} sx={{ mt: 1.5 }}>
          {consentError}
        </Alert>
      )}
      {footer && <Box sx={{ mt: 1 }}>{footer}</Box>}

      <MicConsent
        open={ask || loop.needsConsent}
        onClose={() => {
          setAsk(false);
          loop.clearNeedsConsent();
        }}
        onAllowed={() => {
          setAsk(false);
          loop.clearNeedsConsent();
          onConsented();
          void loop.start();
        }}
        onError={setConsentError}
      />
    </Box>
  );
}
