"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import GTranslateRounded from "@mui/icons-material/GTranslateRounded";
import { Thinking } from "@/components/ui";
import MicAsk from "./MicAsk";
import { EXPLAIN_AGAIN, EXPLAIN_IN, type Native } from "./native";

const KEY = "kl_class_explain";
const readExplain = () => {
  try {
    return typeof window !== "undefined" && localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * The "Raise hand" panel: speak (any of English / Kannada / Telugu) or type, an "Explain in my language" switch,
 * and one-tap chips so a student with little English is never stuck.
 */
export default function RaiseHand({ audioConsent, native, busy, onAsk }: { audioConsent: boolean; native: Native; busy: boolean; onAsk: (text: string, explainIn: boolean) => Promise<boolean> }) {
  const [question, setQuestion] = useState("");
  const [explain, setExplain] = useState(readExplain);
  const nativeName = EXPLAIN_IN[native];

  function toggle(v: boolean) {
    setExplain(v);
    try {
      localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
      /* private mode: the choice just is not remembered */
    }
  }
  async function send(text: string, forceNative = false) {
    const t = text.trim();
    if (!t || busy) return;
    if (await onAsk(t, explain || forceNative)) setQuestion("");
  }

  const chips: { label: string; text: string; native?: boolean }[] = [
    { label: EXPLAIN_AGAIN[native], text: "Please explain this part again in simple words.", native: true },
    { label: "Give me an example", text: "Please give me an example." },
    { label: "I did not understand", text: "I did not understand. Please explain this part again, more simply." },
  ];

  return (
    <Box sx={{ mt: 2, p: { xs: 1.75, sm: 2 }, borderRadius: "20px", border: 1, borderColor: "divider", bgcolor: "surfaceContainerLow" }}>
      <Typography sx={{ fontWeight: 700, mb: 1.25 }}>Ask Ms. Kavya anything about this part</Typography>

      <MicAsk
        audioConsent={audioConsent}
        disabled={busy}
        onText={(t, language) => {
          setQuestion(t);
          void send(t, language === "kn" || language === "te" || language === "hi");
        }}
      />

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1.75 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="…or type here: Why do we say “have been”?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void send(question)}
          sx={{ "& .MuiInputBase-root": { minHeight: 44 } }}
          slotProps={{ htmlInput: { maxLength: 600, "aria-label": "Your question" } }}
        />
        <Button variant="contained" onClick={() => void send(question)} disabled={!question.trim() || busy} sx={{ flexShrink: 0, minHeight: 44 }}>
          Ask
        </Button>
      </Stack>

      <FormControlLabel
        sx={{ mt: 0.5, ml: 0, mr: 0, minHeight: 44, alignItems: "center", "& .MuiFormControlLabel-label": { fontWeight: 650, fontSize: 15, minWidth: 0 } }}
        control={<Switch checked={explain} onChange={(e) => toggle(e.target.checked)} />}
        label={
          <Box component="span" lang={native} className={native}>
            {nativeName}
          </Box>
        }
      />

      <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 0.5, flexWrap: "wrap" }} aria-label="Quick questions">
        {chips.map((c) => (
          <Button
            key={c.label}
            variant="outlined"
            disabled={busy}
            startIcon={c.native ? <GTranslateRounded /> : undefined}
            onClick={() => void send(c.text, !!c.native)}
            sx={{ minHeight: 44, borderRadius: 999, textTransform: "none", fontWeight: 650, textAlign: "left", maxWidth: "100%" }}
          >
            {c.label}
          </Button>
        ))}
      </Stack>

      {busy && (
        <Box sx={{ mt: 1.5 }}>
          <Thinking label="Ms. Kavya is answering" note="Runs on this computer: about 20–40 seconds. Words appear in the captions as she writes." />
        </Box>
      )}
    </Box>
  );
}
