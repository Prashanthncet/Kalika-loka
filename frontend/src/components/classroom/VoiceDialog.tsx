"use client";
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import RadioButtonUncheckedRounded from "@mui/icons-material/RadioButtonUncheckedRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import { NATIVE_NAME, type Native } from "./native";
import { setNativePrefs, speakNative, stopNative, useNativePrefs, useVoiceOffer, type NativePrefs } from "./nativeVoice";
import { onVoicesReady } from "./voice";

const SAMPLE: Record<"kn" | "te", string> = {
  kn: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಟೀಚರ್. ಇವತ್ತು ಒಟ್ಟಿಗೆ English ಕಲಿಯೋಣ.",
  te: "నమస్కారం! నేను మీ టీచర్‌ని. ఈ రోజు కలిసి English నేర్చుకుందాం.",
};

function deviceVoiceName(lang: "kn" | "te"): string | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang))?.name ?? null;
}

type Engine = NativePrefs["engine"];

/** "Teacher's voice": choose a natural Kannada/Telugu voice (with a preview), the device's own voice, or captions only. */
export default function VoiceDialog({ open, onClose, lang }: { open: boolean; onClose: () => void; lang: Native }) {
  const prefs = useNativePrefs();
  const offer = useVoiceOffer();
  const [sample, setSample] = useState<"kn" | "te">(lang === "te" ? "te" : "kn");
  const [busy, setBusy] = useState<string | null>(null); // which preview is loading or playing
  const [playing, setPlaying] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [device, setDevice] = useState<{ kn: string | null; te: string | null }>({ kn: null, te: null });

  useEffect(() => onVoicesReady(() => setDevice({ kn: deviceVoiceName("kn"), te: deviceVoiceName("te") })), []);
  useEffect(() => {
    if (!open) {
      stopNative();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the preview state when the dialog closes
      setBusy(null);
      setPlaying(null);
      setNote(null);
    }
  }, [open]);

  const aiOk = !!offer?.native && offer.voices.length > 0;
  const deviceName = device[sample];

  function pickEngine(e: Engine) {
    setNativePrefs({ engine: e });
  }
  async function preview(id: string) {
    if (playing === id || busy === id) {
      stopNative();
      return;
    }
    setNote(null);
    setBusy(id);
    const ok = await speakNative(SAMPLE[sample], sample, {
      voice: id,
      onLoading: (l) => {
        if (!l) setPlaying(id);
      },
    });
    setBusy(null);
    setPlaying(null);
    if (!ok) setNote("This voice is busy right now. Please try again in a minute, or choose another voice.");
  }
  function previewDevice() {
    if (!("speechSynthesis" in window)) return;
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(sample));
    if (!v) return;
    const u = new SpeechSynthesisUtterance(SAMPLE[sample]);
    u.voice = v;
    u.lang = v.lang;
    u.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  const groups: { title: string; gender: "woman" | "man" }[] = [
    { title: "Women's voices", gender: "woman" },
    { title: "Men's voices", gender: "man" },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="voice-title"
      sx={{ "& .MuiDialog-container": { alignItems: { xs: "flex-end", sm: "center" } }, "& .MuiDialog-paper": { m: { xs: 0, sm: 3 }, width: { xs: "100%", sm: undefined }, maxHeight: { xs: "88dvh", sm: "calc(100% - 48px)" }, borderRadius: { xs: "28px 28px 0 0", sm: "28px" } } }}
    >
      <DialogTitle id="voice-title" sx={{ fontWeight: 800, pb: 0.5 }}>
        Teacher&apos;s voice
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Typography color="text.secondary" sx={{ fontSize: 14.5, mb: 1.5 }}>
          Choose how Ms. Kavya sounds when she speaks <span lang="kn" className="kn">ಕನ್ನಡ</span> or <span lang="te" className="te">తెలుగు</span>. Tap ▶ to hear a voice.
        </Typography>

        <ToggleButtonGroup exclusive size="small" value={sample} onChange={(_, v) => v && setSample(v)} aria-label="Language to preview" sx={{ mb: 1.5 }}>
          {(["kn", "te"] as const).map((l) => (
            <ToggleButton key={l} value={l} sx={{ minHeight: 44, px: 2, textTransform: "none", fontWeight: 700 }}>
              <span lang={l} className={l}>
                {NATIVE_NAME[l].native}
              </span>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        {/* natural voices */}
        <EngineRow selected={prefs.engine === "ai"} disabled={!aiOk} onSelect={() => pickEngine("ai")} title="Natural voice" badge="Recommended" detail={offer === null ? "Checking…" : aiOk ? "Sounds like a real teacher, also for sentences that mix English words." : "Not available on this server right now."} />
        {aiOk && (
          <Box sx={{ ml: { xs: 0, sm: 1 }, mb: 1, opacity: prefs.engine === "ai" ? 1 : 0.55 }}>
            {groups.map((g) => (
              <Box key={g.gender}>
                <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "text.secondary", mt: 1, mb: 0.25 }}>{g.title}</Typography>
                {offer!.voices
                  .filter((v) => v.gender === g.gender)
                  .map((v) => {
                    const chosen = prefs.voice === v.id;
                    const active = busy === v.id || playing === v.id;
                    return (
                      <Stack key={v.id} direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
                        <Box
                          component="button"
                          role="radio"
                          aria-checked={chosen && prefs.engine === "ai"}
                          onClick={() => setNativePrefs({ engine: "ai", voice: v.id })}
                          sx={{ all: "unset", cursor: "pointer", boxSizing: "border-box", flex: 1, minWidth: 0, minHeight: 48, display: "flex", alignItems: "center", gap: 1.25, px: 1, borderRadius: "14px", "&:hover": { bgcolor: "action.hover" }, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" } }}
                        >
                          {chosen && prefs.engine === "ai" ? <CheckCircleRounded color="primary" /> : <RadioButtonUncheckedRounded sx={{ color: "text.disabled" }} />}
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 700, fontSize: 15, lineHeight: 1.25 }}>{v.label}</Typography>
                            <Typography color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.25 }}>
                              {v.style}
                            </Typography>
                          </Box>
                        </Box>
                        <IconButton aria-label={active ? `Stop ${v.label}` : `Preview ${v.label}`} onClick={() => void preview(v.id)} sx={{ width: 44, height: 44, color: "primary.main", flexShrink: 0 }}>
                          {busy === v.id && playing !== v.id ? <CircularProgress size={22} /> : active ? <StopRounded /> : <PlayArrowRounded />}
                        </IconButton>
                      </Stack>
                    );
                  })}
              </Box>
            ))}
            {note && (
              <Typography role="status" sx={{ mt: 1, fontSize: 13.5, color: "warning.main" }}>
                {note}
              </Typography>
            )}
          </Box>
        )}

        {/* this device */}
        <Stack direction="row" sx={{ alignItems: "stretch", gap: 0.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <EngineRow selected={prefs.engine === "device"} disabled={!deviceName} onSelect={() => pickEngine("device")} title="This device's voice" detail={deviceName ? `Found: ${deviceName}` : `No ${NATIVE_NAME[sample].english} voice is installed on this device.`} />
          </Box>
          {deviceName && (
            <IconButton aria-label="Preview this device's voice" onClick={previewDevice} sx={{ width: 44, height: 44, alignSelf: "center", color: "primary.main" }}>
              <PlayArrowRounded />
            </IconButton>
          )}
        </Stack>

        <EngineRow selected={prefs.engine === "off"} onSelect={() => pickEngine("off")} title="Captions only" detail="No spoken Kannada or Telugu. English is still spoken." />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="contained" onClick={onClose} sx={{ minHeight: 44, borderRadius: 999, px: 3 }}>
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function EngineRow({ selected, disabled, onSelect, title, badge, detail }: { selected: boolean; disabled?: boolean; onSelect: () => void; title: string; badge?: string; detail: string }) {
  return (
    <Box
      component="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && onSelect()}
      sx={{ all: "unset", cursor: disabled ? "not-allowed" : "pointer", boxSizing: "border-box", width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 1.25, px: 1.25, py: 0.75, my: 0.5, borderRadius: "16px", border: 1, borderColor: selected ? "primary.main" : "divider", bgcolor: selected ? "primaryContainer.main" : "transparent", opacity: disabled ? 0.55 : 1, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" } }}
    >
      {selected ? <CheckCircleRounded color="primary" /> : <RadioButtonUncheckedRounded sx={{ color: "text.disabled" }} />}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 750, fontSize: 15.5, lineHeight: 1.3 }}>
          {title}
          {badge && (
            <Box component="span" sx={{ ml: 1, px: 0.9, py: 0.2, borderRadius: 999, bgcolor: "primary.main", color: "primary.contrastText", fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", verticalAlign: "middle" }}>
              {badge}
            </Box>
          )}
        </Typography>
        <Typography color="text.secondary" sx={{ fontSize: 13.5, lineHeight: 1.35 }}>
          {detail}
        </Typography>
      </Box>
    </Box>
  );
}
