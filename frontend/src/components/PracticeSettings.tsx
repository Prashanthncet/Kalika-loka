"use client";
import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import { ACCENT_OPTIONS, FOCUS_OPTIONS, LENGTH_OPTIONS, setPractice, STYLE_OPTIONS, usePractice, type Practice } from "@/lib/practice";
import Waveform from "./Waveform";

/** Microphone check: pick a device, speak, and see whether the level is healthy. Nothing is recorded or sent. */
function MicTest() {
  const p = usePractice();
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [peak, setPeak] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  async function start() {
    setMsg(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: p.micId ? { deviceId: { ideal: p.micId } } : true });
      setStream(s);
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput"));
    } catch {
      setMsg("Microphone access was blocked. Allow it in your browser settings.");
    }
  }
  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setPeak(0);
  }
  const level = Math.round((peak / 255) * 100);
  const verdict = !stream ? null : level < 8 ? "I can barely hear you. Speak up or move the microphone closer." : level > 95 ? "Very loud. Move a little further away." : "Your microphone sounds good.";

  return (
    <Stack spacing={1.5}>
      <Typography variant="h6" component="h3">Microphone test</Typography>
      {devices.length > 1 && (
        <TextField select size="small" label="Microphone" value={p.micId} onChange={(e) => (stop(), setPractice({ micId: e.target.value }))} fullWidth>
          <MenuItem value="">Default</MenuItem>
          {devices.map((d, i) => (
            <MenuItem key={d.deviceId || i} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</MenuItem>
          ))}
        </TextField>
      )}
      {stream ? (
        <>
          <Waveform stream={stream} onLevel={setPeak} />
          <LinearProgress variant="determinate" value={level} aria-label="Microphone level" sx={{ height: 8, borderRadius: 4 }} />
          <Typography variant="body2" role="status">{verdict}</Typography>
          <Button onClick={stop} sx={{ alignSelf: "flex-start" }}>Stop test</Button>
        </>
      ) : (
        <Button variant="tonal" onClick={start} sx={{ alignSelf: "flex-start" }}>Test my microphone</Button>
      )}
      {msg && <Alert severity="warning">{msg}</Alert>}
    </Stack>
  );
}

export default function PracticeSettings() {
  const [open, setOpen] = useState(false);
  const p = usePractice();
  const set = <K extends keyof Practice>(k: K) => (e: React.ChangeEvent<HTMLInputElement>) => setPractice({ [k]: k === "minutes" ? Number(e.target.value) : e.target.value } as Partial<Practice>);
  return (
    <>
      <Button startIcon={<TuneOutlined />} onClick={() => setOpen(true)}>Practice settings</Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" scroll="paper">
        <DialogTitle>Practice settings</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <TextField select label="Tutor focus" value={p.focus} onChange={set("focus")} fullWidth>
              {FOCUS_OPTIONS.map((o) => <MenuItem key={o.id} value={o.id}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="How you get feedback" value={p.style} onChange={set("style")} fullWidth>
              {STYLE_OPTIONS.map((o) => <MenuItem key={o.id} value={o.id}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="Your English accent (speech recognition)" value={p.accent} onChange={set("accent")} fullWidth helperText="Used by your browser's speech recognition.">
              {ACCENT_OPTIONS.map((o) => <MenuItem key={o.id} value={o.id}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="Session length" value={p.minutes} onChange={set("minutes")} fullWidth>
              {LENGTH_OPTIONS.map((m) => <MenuItem key={m} value={m}>{m ? `${m} minutes` : "No limit"}</MenuItem>)}
            </TextField>
            <FormControlLabel control={<Switch checked={p.dock} onChange={(e) => setPractice({ dock: e.target.checked })} />} label="Show Lumi, my buddy, on large screens" />
            <MicTest />
            <Box>
              <Typography variant="h6" component="h3" gutterBottom>Keyboard shortcuts</Typography>
              <Typography variant="body2" color="text.secondary" component="div">
                <b>Space</b> start or stop recording · <b>Esc</b> stop the tutor&apos;s voice · <b>Alt + M</b> mute or unmute · <b>Alt + T</b> dark or light theme
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
