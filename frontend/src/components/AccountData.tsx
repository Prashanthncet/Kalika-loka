"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { api } from "@/lib/client";

/** Privacy controls: audio consent, data export, account deletion (PRD §13). */
export default function AccountData({ audioConsent }: { audioConsent: boolean }) {
  const router = useRouter();
  const [consent, setConsent] = useState(audioConsent);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(v: boolean) {
    setConsent(v);
    try {
      await api("/me/consent", { method: "PATCH", json: { audioConsent: v } });
    } catch (e) {
      setConsent(!v);
      setError((e as Error).message);
    }
  }

  async function del() {
    try {
      await api("/me/data", { method: "DELETE" });
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setConfirm(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h2">
        Privacy and data
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      <FormControlLabel
        control={<Switch checked={consent} onChange={(e) => toggle(e.target.checked)} />}
        label="Allow microphone recordings to be processed for speech practice"
      />
      <Typography variant="body2" color="text.secondary">
        Recordings are sent to the speech service, turned into text and then discarded. We never keep raw audio or use it to train models.
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button variant="tonal" component="a" href="/api/v1/me/data" download>
          Download my data
        </Button>
        <Button variant="outlined" color="error" onClick={() => setConfirm(true)}>
          Delete my account
        </Button>
      </Stack>
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogContent>
          <DialogContentText>This permanently removes your profile, progress, saved words and conversations. It cannot be undone.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button color="error" onClick={del}>
            Delete everything
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
