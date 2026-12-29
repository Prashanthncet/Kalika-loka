"use client";
import type { ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import GraphicEqRounded from "@mui/icons-material/GraphicEqRounded";
import MicRounded from "@mui/icons-material/MicRounded";
import PanToolRounded from "@mui/icons-material/PanToolRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import { AnimatePresence, motion } from "motion/react";
import MicConsent from "@/components/talk/MicConsent";
import type { LiveVoice, ReplyVoice } from "./useLiveVoice";

const interruptSx = {
  flexShrink: 0,
  borderRadius: 999,
  minHeight: 44,
  minWidth: 44,
  px: { xs: 1.25, sm: 2 },
  color: "primary.contrastText",
  bgcolor: "primary.main",
  textTransform: "none",
  fontWeight: 700,
  "&:hover": { bgcolor: "primary.dark" },
  "& .MuiButton-startIcon": { mx: { xs: 0, sm: "0 8px 0 -2px" } },
} as const;

function InterruptButton({ onClick }: { onClick: () => void }) {
  return (
    <Button component={motion.button} nativeButton whileTap={{ scale: 0.88 }} onClick={onClick} aria-label="Interrupt Akshara" startIcon={<PanToolRounded sx={{ fontSize: 18 }} />} sx={interruptSx}>
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
        Interrupt
      </Box>
    </Button>
  );
}

/** Stuck to the bottom of a chat. Solid behind the dock, so messages scrolling under it never show through its text. */
const stickyDock = {
  position: "sticky",
  bottom: { xs: "calc(84px + env(safe-area-inset-bottom))", md: 16 },
  zIndex: 2,
  pt: 1,
  background: "linear-gradient(to bottom, rgba(var(--mui-palette-background-defaultChannel) / 0), var(--mui-palette-background-default) 24px)",
  // covers the strip between the dock and the phone nav bar (or the window edge)
  "&::after": { content: '""', position: "absolute", left: 0, right: 0, top: "100%", height: { xs: 6, md: 16 }, bgcolor: "background.default" },
} as const;

/**
 * The conversation input used on Talk, Role-play, Tutor and the writing coach:
 *   idle  -> a rounded composer: type, tap the mic for one message, or tap Live for a hands-free chat
 *   live  -> a status bar with the orb (listening / thinking / speaking), Interrupt and End
 * plus the microphone/consent messages and the "Read replies aloud" switch. Sticks above the phone's bottom nav.
 */
export default function LiveDock({
  lv,
  reply,
  text,
  setText,
  onSubmit,
  busy,
  placeholder,
  caption = "Tap Live to talk hands-free in English, ಕನ್ನಡ or తెలుగు.",
  label = "Your message",
  maxLength = 800,
  sticky = true,
  extra,
}: {
  lv: LiveVoice;
  reply: ReplyVoice;
  text: string;
  setText: (v: string) => void;
  onSubmit: () => void;
  /** A reply is being written (or a turn is being saved). */
  busy: boolean;
  /** Replaces "Say or type anything" while idle. */
  placeholder?: string;
  caption?: ReactNode;
  label?: string;
  maxLength?: number;
  sticky?: boolean;
  /** Extra controls shown in the composer's button row, before Live. */
  extra?: ReactNode;
}) {
  const { voice, live } = lv;
  const speaking = reply.speaking;
  const ph = voice.transcribing || voice.listening ? lv.placeholder : (placeholder ?? lv.placeholder);

  return (
    <Box sx={sticky ? stickyDock : { pt: 1 }}>
      {voice.error && (
        <Alert severity="warning" onClose={() => voice.setError(null)} sx={{ mb: 1 }}>
          {voice.error}
        </Alert>
      )}
      <AnimatePresence>
        {lv.notice && !live && (
          <Box key="notice" component={motion.div} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} sx={{ mb: 1 }}>
            <Alert severity="info" onClose={() => lv.setNotice(null)} role="status">
              {lv.notice}
            </Alert>
          </Box>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {speaking && !live && (
          <Box key="stop" component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
            <InterruptButton onClick={reply.interrupt} />
          </Box>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait" initial={false}>
        {live ? (
          <Box
            key="live"
            component={motion.div}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            sx={{ display: "flex", alignItems: "center", gap: 1.25, pl: 1.25, pr: 1, py: 1, minHeight: 64, borderRadius: 999, bgcolor: "surfaceContainer", border: 1, borderColor: "primary.main", boxShadow: "0 12px 32px -16px rgba(66,133,244,.55)" }}
          >
            <Box sx={{ position: "relative", width: 44, height: 44, flexShrink: 0, display: "grid", placeItems: "center" }}>
              {(voice.listening || speaking) && (
                <Box
                  aria-hidden
                  component={motion.span}
                  initial={{ scale: 0.9, opacity: 0.55 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                  sx={{ position: "absolute", inset: 4, borderRadius: "50%", border: 2, borderColor: speaking ? "#9b72cb" : "#4285f4" }}
                />
              )}
              <Box
                aria-hidden
                component={motion.div}
                animate={speaking ? { scale: [0.9, 1.12, 0.9] } : busy || voice.transcribing ? { rotate: 360 } : voice.speaking ? { scale: 1.25 } : voice.listening ? { scale: [1, 1.08, 1] } : { scale: 0.85 }}
                transition={speaking ? { duration: 0.9, repeat: Infinity } : busy || voice.transcribing ? { duration: 1.4, repeat: Infinity, ease: "linear" } : { duration: 1.8, repeat: Infinity }}
                sx={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#4285f4,#9b72cb 55%,#d96570)" }}
              />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography aria-live="polite" noWrap sx={{ fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>
                {lv.status}
              </Typography>
              <Typography noWrap variant="body2" color="text.secondary" sx={{ lineHeight: 1.25 }}>
                {lv.hint}
              </Typography>
            </Box>
            <AnimatePresence initial={false}>{speaking && <InterruptButton onClick={reply.interrupt} />}</AnimatePresence>
            <IconButton
              component={motion.button}
              nativeButton
              whileTap={{ scale: 0.85 }}
              onClick={lv.endLive}
              aria-label="End live chat"
              sx={{ flexShrink: 0, width: 44, height: 44, bgcolor: "error.main", color: "error.contrastText", "&:hover": { bgcolor: "error.dark" } }}
            >
              <CloseRounded />
            </IconButton>
          </Box>
        ) : (
          <Box
            key="composer"
            component={motion.form}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
            sx={{ px: 1.5, pt: 1, pb: 0.75, borderRadius: "28px", bgcolor: "surfaceContainer", border: 1, borderColor: voice.listening ? "primary.main" : "divider", boxShadow: "0 10px 30px -18px rgba(40,22,10,.45)", transition: "border-color 160ms" }}
          >
            <Box
              component="textarea"
              rows={1}
              value={voice.listening ? voice.interim : text}
              readOnly={voice.listening}
              placeholder={ph}
              aria-label={label}
              maxLength={maxLength}
              onChange={(e) => {
                setText(e.target.value);
                e.currentTarget.style.height = "auto";
                e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 140)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  onSubmit();
                }
              }}
              sx={{ display: "block", width: "100%", boxSizing: "border-box", border: 0, outline: 0, resize: "none", bgcolor: "transparent", color: "text.primary", font: "inherit", fontSize: 17, lineHeight: 1.5, px: 1, py: 1, minHeight: 44, maxHeight: 140, "&::placeholder": { color: "text.disabled" } }}
            />
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>{extra}</Box>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                {voice.supported && (
                  <Button component={motion.button} nativeButton whileTap={{ scale: 0.88 }} whileHover={{ scale: 1.05 }} onClick={() => void lv.startLive()} disabled={busy} startIcon={<GraphicEqRounded />} aria-label="Start a live conversation" sx={{ minHeight: 44, borderRadius: 999, px: 2, textTransform: "none", fontWeight: 700, color: "primary.contrastText", bgcolor: "primary.main", "&:hover": { bgcolor: "primary.dark" } }}>
                    Live
                  </Button>
                )}
                {voice.supported && (
                  <IconButton
                    component={motion.button}
                    nativeButton
                    whileTap={{ scale: 0.86 }}
                    onClick={lv.micClick}
                    disabled={busy}
                    aria-label={voice.listening ? "Stop and send" : "Speak"}
                    sx={{ width: 44, height: 44, color: voice.listening ? "primary.contrastText" : "text.primary", bgcolor: voice.listening ? "primary.main" : "transparent", "&:hover": { bgcolor: voice.listening ? "primary.dark" : "surfaceContainerHigh" }, animation: voice.listening ? "klRing 1.4s ease-out infinite" : "none", "@keyframes klRing": { "0%": { boxShadow: "0 0 0 0 rgba(217,101,112,.5)" }, "100%": { boxShadow: "0 0 0 14px rgba(217,101,112,0)" } } }}
                  >
                    {voice.listening ? <StopRounded /> : <MicRounded />}
                  </IconButton>
                )}
                <IconButton component={motion.button} nativeButton whileTap={{ scale: 0.82, rotate: -12 }} type="submit" aria-label="Send" disabled={busy || voice.listening || !text.trim()} sx={{ width: 44, height: 44, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "surfaceContainerHigh" } }}>
                  <ArrowUpwardRounded />
                </IconButton>
              </Stack>
            </Stack>
          </Box>
        )}
      </AnimatePresence>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", px: 1.5, mt: 0.75, gap: 1, flexWrap: "wrap" }}>
        <Typography variant="caption" color="text.disabled">
          {caption}
        </Typography>
        <Button onClick={reply.toggle} sx={{ minHeight: 44, textTransform: "none", color: "text.secondary" }}>
          Read replies aloud: {reply.voiceOn ? "On" : "Off"}
        </Button>
      </Stack>
      <MicConsent open={lv.askConsent} onClose={() => lv.setAskConsent(false)} onAllowed={lv.consentAllowed} onError={(m) => voice.setError(m)} />
    </Box>
  );
}
