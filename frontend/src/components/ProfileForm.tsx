"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
export type ProfileInput = {
  name?: string;
  supportLanguage: "kn" | "en";
  level: "beginner" | "elementary" | "intermediate" | "advanced";
  goal: "college" | "interview" | "placement" | "daily_conversation" | "presentations";
  dailyTargetMinutes: number;
};

const LANGS = [
  { v: "kn", l: "ಕನ್ನಡ + English" },
  { v: "en", l: "English only" },
] as const;
const LEVELS = [
  { v: "beginner", l: "Beginner" },
  { v: "elementary", l: "Elementary" },
  { v: "intermediate", l: "Intermediate" },
  { v: "advanced", l: "Advanced" },
] as const;
const GOALS = [
  { v: "college", l: "College" },
  { v: "interview", l: "Interview" },
  { v: "placement", l: "Placement" },
  { v: "daily_conversation", l: "Daily conversation" },
  { v: "presentations", l: "Presentations" },
] as const;

function Group<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { v: T; l: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <Stack spacing={1}>
      <Typography variant="h6" component="h2">
        {label}
      </Typography>
      <ToggleButtonGroup
        exclusive
        value={value}
        onChange={(_, v) => v && onChange(v)}
        aria-label={label}
        color="primary"
        sx={{ flexWrap: "wrap", gap: 1, "& .MuiToggleButtonGroup-grouped": { border: 1, borderColor: "divider", borderRadius: "100px !important", mx: 0 } }}
      >
        {options.map((o) => (
          <ToggleButton key={o.v} value={o.v} sx={{ px: 2.5 }}>
            {o.l}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Stack>
  );
}

export default function ProfileForm({ initial, submitLabel }: { initial: ProfileInput; submitLabel: string }) {
  const router = useRouter();
  const [p, setP] = useState<ProfileInput>({ ...initial, name: initial.name === "Learner" ? "" : initial.name });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/v1/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...p, name: p.name?.trim() || undefined }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error?.message ?? "Could not save. Try again.");
        return;
      }
      setSaved(true);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={4}>
      {error && <Alert severity="error">{error}</Alert>}
      {saved && <Alert severity="success">Saved.</Alert>}
      <TextField label="What should we call you?" value={p.name ?? ""} onChange={(e) => setP({ ...p, name: e.target.value })} slotProps={{ htmlInput: { maxLength: 80 } }} sx={{ maxWidth: 480 }} autoComplete="given-name" />
      <Group label="Support language" value={p.supportLanguage} options={LANGS} onChange={(v) => setP({ ...p, supportLanguage: v })} />
      <Group label="Your English level" value={p.level} options={LEVELS} onChange={(v) => setP({ ...p, level: v })} />
      <Group label="Your goal" value={p.goal} options={GOALS} onChange={(v) => setP({ ...p, goal: v })} />
      <Stack spacing={1}>
        <Typography variant="h6" component="h2" id="daily-target">
          Daily target: {p.dailyTargetMinutes} minutes
        </Typography>
        <Slider
          aria-labelledby="daily-target"
          value={p.dailyTargetMinutes}
          min={5}
          max={60}
          step={5}
          marks
          onChange={(_, v) => setP({ ...p, dailyTargetMinutes: v as number })}
          sx={{ maxWidth: 480 }}
        />
      </Stack>
      <Button variant="contained" size="large" onClick={save} disabled={busy} sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}>
        {busy ? "Saving…" : submitLabel}
      </Button>
    </Stack>
  );
}
