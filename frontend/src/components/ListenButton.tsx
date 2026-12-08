"use client";
import { useRef, useState } from "react";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import VolumeUpOutlined from "@mui/icons-material/VolumeUpOutlined";
import { getVoiceId, pickBrowserVoice, presetById } from "@/lib/voices";

let serverTtsDownUntil = 0; // after a failure, skip the server for a while instead of delaying every click

/**
 * Plays text aloud in the learner's chosen voice. Tries the Kokoro/Piper service first (English presets only),
 * then falls back to the browser's SpeechSynthesis voices.
 */
export async function speak(text: string, lang: "en" | "kn" = "en", audioRef?: { current: HTMLAudioElement | null }, presetId = getVoiceId()) {
  const preset = presetById(presetId);
  if (lang === "en" && preset.kokoro && Date.now() > serverTtsDownUntil) {
    try {
      const res = await fetch("/api/v1/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang, voice: preset.kokoro }) });
      if (!res.ok) throw new Error("tts unavailable");
      const url = URL.createObjectURL(await res.blob());
      const a = new Audio(url);
      if (audioRef) audioRef.current = a;
      a.onended = () => URL.revokeObjectURL(url);
      await a.play();
      return;
    } catch {
      serverTtsDownUntil = Date.now() + 2 * 60_000;
    }
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickBrowserVoice(preset, lang);
    if (v) u.voice = v;
    u.lang = v?.lang ?? (lang === "kn" ? "kn-IN" : "en-IN");
    u.rate = lang === "kn" ? 0.9 : preset.rate;
    u.pitch = lang === "kn" ? 1 : preset.pitch;
    window.speechSynthesis.speak(u);
  }
}

export default function ListenButton({ text, lang = "en", label, compact }: { text: string; lang?: "en" | "kn"; label?: string; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLAudioElement | null>(null);
  async function go() {
    setBusy(true);
    try {
      await speak(text, lang, ref);
    } finally {
      setBusy(false);
    }
  }
  const aria = label ?? "Listen";
  return compact ? (
    <IconButton onClick={go} disabled={busy} aria-label={aria} sx={{ color: "primary.main", "&:hover": { bgcolor: "surfaceContainer" } }}>
      <VolumeUpOutlined sx={{ fontSize: 21 }} />
    </IconButton>
  ) : (
    <Button variant="tonal" startIcon={<VolumeUpOutlined />} onClick={go} disabled={busy}>
      {aria}
    </Button>
  );
}
