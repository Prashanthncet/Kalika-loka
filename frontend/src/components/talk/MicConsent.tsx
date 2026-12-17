"use client";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { api } from "@/lib/client";

/** Same consent flow as Recorder: ask once, store it with PATCH /me/consent. */
export default function MicConsent({ open, onClose, onAllowed, onError }: { open: boolean; onClose: () => void; onAllowed: () => void; onError: (m: string) => void }) {
  async function allow() {
    try {
      await api("/me/consent", { method: "PATCH", json: { audioConsent: true } });
      onAllowed();
    } catch (e) {
      onError((e as Error).message);
      onClose();
    }
  }
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Use your microphone?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Your voice is turned into text by the speech service on this computer and the recording is discarded straight away. If that service is not running, your browser&apos;s speech recognition is used instead (Chrome and Edge send the audio to their own online service). We only keep the text, never your audio, and never use it to train models. You can change this in Profile at any time, or type instead.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Not now</Button>
        <Button variant="contained" onClick={allow}>
          Allow
        </Button>
      </DialogActions>
    </Dialog>
  );
}
