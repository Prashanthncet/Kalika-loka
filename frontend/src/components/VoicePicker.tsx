"use client";
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import { speak } from "./ListenButton";
import { browserVoices, getVoiceId, PRESETS, pickBrowserVoice, presetById, setVoiceId } from "@/lib/voices";

const GROUPS = ["Female", "Male", "Kids"] as const;

/** Top-bar button + dialog: pick one of 5 female, 5 male or 2 kids' voices and hear a preview. */
export default function VoicePicker() {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("f1");
  const [, force] = useState(0);

  useEffect(() => {
    setId(getVoiceId()); // eslint-disable-line react-hooks/set-state-in-effect
    const bump = () => force((n) => n + 1);
    window.speechSynthesis?.addEventListener?.("voiceschanged", bump); // Chrome loads voices late
    return () => window.speechSynthesis?.removeEventListener?.("voiceschanged", bump);
  }, []);

  const none = open && browserVoices().filter((v) => v.lang.toLowerCase().startsWith("en")).length === 0;

  function choose(next: string) {
    setId(next);
    setVoiceId(next);
    void speak("Hello! This is how I will read English to you.", "en", undefined, next);
  }

  return (
    <>
      <IconButton onClick={() => setOpen(true)} aria-label="Choose reading voice">
        <RecordVoiceOverOutlined />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" aria-labelledby="voice-title">
        <DialogTitle id="voice-title" sx={{ fontWeight: 800, letterSpacing: "-0.03em", fontSize: 26, pb: 1 }}>
          Choose a <em className="serif" style={{ color: "var(--mui-palette-primary-main)" }}>voice</em>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5}>
            <Typography variant="body2" color="text.secondary">
              Tap a voice to hear it. With the speech service running you get the Kokoro voices; otherwise your browser&apos;s own voices are used, so how different they sound depends on what is installed on your device.
            </Typography>
            {none && (
              <Typography variant="body2" color="warning.main">
                No English voices were found in this browser yet. Try again in a moment, or install an English voice in your system settings.
              </Typography>
            )}
            {GROUPS.map((g) => (
              <Box key={g}>
                <Typography variant="overline" component="h3" sx={{ display: "block", mb: 1, color: "text.secondary" }}>
                  {g === "Kids" ? "Kids (higher-pitched browser voice)" : g}
                </Typography>
                <ToggleButtonGroup exclusive value={id} onChange={(_, v) => v && choose(v)} aria-label={`${g} voices`} sx={{ "& .MuiToggleButtonGroup-grouped": { mx: 0, px: 2 } }}>
                  {PRESETS.filter((p) => p.group === g).map((p) => {
                    const bv = open ? pickBrowserVoice(p, "en") : undefined;
                    return (
                      <ToggleButton key={p.id} value={p.id} aria-label={`${g} voice ${p.label}`} title={bv ? `Browser voice: ${bv.name}` : undefined}>
                        {p.label}
                      </ToggleButton>
                    );
                  })}
                </ToggleButtonGroup>
              </Box>
            ))}
            <Typography className="serif" sx={{ fontSize: 17, color: "text.secondary" }}>
              Selected: {presetById(id).group} · {presetById(id).label}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setOpen(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
