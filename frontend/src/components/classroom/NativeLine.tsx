"use client";
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import TranslateRounded from "@mui/icons-material/TranslateRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import { api } from "@/lib/client";
import { STAGE_ACCENT, STAGE_MUTED, STAGE_TEXT } from "./Stage";
import { hasVoice, SEE_IN, type Native } from "./native";
import { getNativePrefs, speakNative, useVoiceOffer } from "./nativeVoice";
import { onVoicesReady } from "./voice";

const cache = new Map<string, string>(); // `${lang}:${text}` -> translation (shared by every lesson on this page)

/**
 * "See in Kannada/Telugu": the natural translation of the line being shown in the captions.
 * Stays on once opened, so the next lines are translated as the class goes on.
 */
export default function NativeLine({ text, lang, onListen }: { text: string; lang: Native; onListen?: () => void }) {
  const [open, setOpen] = useState(false);
  const key = `${lang}:${text}`;
  const [, bump] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [voice, setVoice] = useState(false);
  const inflight = useRef<string | null>(null);
  const offer = useVoiceOffer();
  const canListen = voice || !!offer?.native;

  useEffect(() => onVoicesReady(() => setVoice(hasVoice(lang))), [lang]);

  const out = cache.get(key);
  useEffect(() => {
    if (!open || !text || cache.has(key) || inflight.current === key) return;
    inflight.current = key;
    let live = true;
    api<{ translated: string }>("/translate/english", { method: "POST", json: { text, lang } })
      .then((r) => {
        cache.set(key, r.translated);
        if (live) bump((n) => n + 1);
      })
      .catch(() => live && setFailed(key))
      .finally(() => {
        if (inflight.current === key) inflight.current = null;
      });
    return () => {
      live = false;
      if (inflight.current === key) inflight.current = null;
    };
  }, [open, key, text, lang]);

  async function listen() {
    if (!out) return;
    onListen?.();
    const p = getNativePrefs();
    if (p.engine === "ai" && (await speakNative(out, lang, { voice: p.voice }))) return;
    if (!("speechSynthesis" in window)) return;
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
    if (!v) return;
    const u = new SpeechSynthesisUtterance(out);
    u.voice = v;
    u.lang = v.lang;
    u.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  return (
    <Box sx={{ mt: 0.5, px: { xs: 0.5, md: 1 } }}>
      <Button
        size="small"
        startIcon={<TranslateRounded />}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        sx={{ height: 44, minHeight: 44, px: 1.5, textTransform: "none", fontWeight: 700, fontSize: 14.5, color: STAGE_ACCENT, borderRadius: 999, "&:hover": { bgcolor: "rgba(255,255,255,.08)" } }}
      >
        <span lang={lang} className={lang}>
          {open ? "Hide" : SEE_IN[lang]}
        </span>
      </Button>
      {open && (
        <Box role="status" aria-live="polite" sx={{ display: "flex", alignItems: "flex-start", gap: 0.5, mt: 0.25, px: 1.5, py: 1, borderRadius: "14px", bgcolor: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.1)" }}>
          <Typography lang={lang} className={lang} sx={{ flex: 1, minWidth: 0, fontSize: { xs: 17, md: 19 }, lineHeight: 1.6, color: out ? STAGE_TEXT : STAGE_MUTED, overflowWrap: "anywhere" }}>
            {out ?? (failed === key ? "Could not translate right now. Tap Hide and try again." : "Translating…")}
          </Typography>
          {out && canListen && (
            <IconButton aria-label="Listen to this line" onClick={() => void listen()} sx={{ width: 44, height: 44, color: STAGE_ACCENT, flexShrink: 0 }}>
              <VolumeUpRounded />
            </IconButton>
          )}
        </Box>
      )}
    </Box>
  );
}
