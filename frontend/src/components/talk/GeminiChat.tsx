"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import VolumeUpOutlined from "@mui/icons-material/VolumeUpOutlined";
import { motion } from "motion/react";
import ListenButton, { speak } from "@/components/ListenButton";
import type { TalkCorrection, TalkSlip, TalkTeach } from "./types";

const enter = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const } };

/** Gemini-style spark that gently pulses while the tutor is working. */
export function Spark({ busy, size = 28 }: { busy?: boolean; size?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
        color: "#4285f4",
        animation: busy ? "klSpin 2.4s linear infinite" : "none",
        "@keyframes klSpin": { to: { transform: "rotate(360deg)" } },
        "& svg": { fontSize: size, fill: "url(#klSparkGrad)" },
      }}
    >
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="klSparkGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4285f4" />
            <stop offset="0.55" stopColor="#9b72cb" />
            <stop offset="1" stopColor="#d96570" />
          </linearGradient>
        </defs>
      </svg>
      <AutoAwesomeRounded />
    </Box>
  );
}

/** What you said: a soft rounded bubble on the right, like Gemini. */
export function UserMessage({ text, spoken, lang }: { text: string; spoken: boolean; lang?: string }) {
  return (
    <Box component={motion.div} {...enter} sx={{ alignSelf: "flex-end", maxWidth: { xs: "88%", sm: "76%" } }}>
      <Box sx={{ px: 2.25, py: 1.25, bgcolor: "surfaceContainerHigh", borderRadius: "24px 24px 6px 24px" }}>
        <Typography sx={{ fontSize: 16.5, lineHeight: 1.55, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{text}</Typography>
      </Box>
      <Typography variant="caption" color="text.disabled" sx={{ display: "block", textAlign: "right", pr: 1, mt: 0.25 }}>
        {spoken ? "Spoken" : "Typed"}
        {lang === "kn" ? " · ಕನ್ನಡ" : lang === "te" ? " · తెలుగు" : ""}
      </Typography>
    </Box>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <IconButton
      size="small"
      aria-label="Copy"
      onClick={() => {
        void navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      sx={{ color: "text.secondary" }}
    >
      {done ? <CheckRounded sx={{ fontSize: 18 }} /> : <ContentCopyRounded sx={{ fontSize: 18 }} />}
    </IconButton>
  );
}

/** "Say it in English": what they said in Kannada/Telugu, and the English sentence to repeat. */
function TeachCard({ teach }: { teach: TalkTeach }) {
  return (
    <Box component={motion.div} {...enter} sx={{ mt: 1.5, p: 2, borderRadius: "20px", bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" }}>
      <Typography variant="overline" sx={{ color: "inherit", opacity: 0.8, lineHeight: 1.2 }}>
        Say it in English
      </Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", mt: 0.5 }}>
        <Typography sx={{ flex: 1, fontSize: 19, fontWeight: 700, lineHeight: 1.4, color: "inherit", overflowWrap: "anywhere" }}>{teach.say_it}</Typography>
        <ListenButton text={teach.say_it} compact label="Hear the English sentence" />
      </Stack>
      {teach.meaning && (
        <Typography variant="body2" sx={{ color: "inherit", opacity: 0.85, mt: 0.5, overflowWrap: "anywhere" }}>
          You said: {teach.meaning}
        </Typography>
      )}
      {teach.note && (
        <Typography variant="body2" sx={{ color: "inherit", opacity: 0.85, mt: 0.5, overflowWrap: "anywhere" }}>
          Tip: {teach.note}
        </Typography>
      )}
    </Box>
  );
}

/** The correction, shown after the tutor has answered (never in the middle of what you were saying). */
function CorrectionCard({ correction, natural, original, slips }: { correction: TalkCorrection | null; natural?: string; original: string; slips?: TalkSlip[] }) {
  const showNatural = !!natural && natural.trim().toLowerCase() !== original.trim().toLowerCase();
  if (!correction && !showNatural) return null;
  return (
    <Box component={motion.div} {...enter} sx={{ mt: 1.5, p: 2, borderRadius: "20px", border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
      <Typography variant="overline" sx={{ color: "primary.main", lineHeight: 1.2 }}>
        Quick correction
      </Typography>
      {correction && (
        <Box sx={{ mt: 0.5 }}>
          <Typography sx={{ overflowWrap: "anywhere" }}>
            <Box component="span" sx={{ textDecoration: "line-through", color: "text.secondary" }}>
              {correction.original}
            </Box>
            <Box component="span" sx={{ mx: 1 }}>
              →
            </Box>
            <b>{correction.corrected}</b>
          </Typography>
          {correction.why && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {correction.why}
            </Typography>
          )}
        </Box>
      )}
      {showNatural && (
        <Typography variant="body2" sx={{ mt: 0.75, overflowWrap: "anywhere" }}>
          <b>More natural:</b> {natural}
        </Typography>
      )}
      {slips && slips.length > 0 && (
        <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 0.75 }}>
          {slips.length} small slip{slips.length > 1 ? "s" : ""} saved to your mistake book
        </Typography>
      )}
    </Box>
  );
}

/** The tutor's answer: no bubble, just text next to the spark, with Gemini-like action icons underneath. */
export function TutorMessage({
  text,
  streaming,
  teach,
  correction,
  natural,
  original,
  slips,
  kannadaHint,
}: {
  text: string;
  streaming?: boolean;
  teach?: TalkTeach | null;
  correction?: TalkCorrection | null;
  natural?: string;
  original?: string;
  slips?: TalkSlip[];
  kannadaHint?: string;
}) {
  return (
    <Stack component={motion.div} {...enter} direction="row" spacing={1.5} sx={{ alignSelf: "stretch", alignItems: "flex-start", maxWidth: 720 }}>
      <Box sx={{ pt: 0.25 }}>
        <Spark busy={streaming} />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: { xs: 16.5, md: 17.5 }, lineHeight: 1.65, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
          {text}
          {streaming && <Box component="span" aria-hidden sx={{ display: "inline-block", width: 8, height: 8, ml: 0.75, borderRadius: "50%", bgcolor: "primary.main", animation: "klPulse 1s ease-in-out infinite", "@keyframes klPulse": { "50%": { opacity: 0.25 } } }} />}
        </Typography>
        {!streaming && teach && <TeachCard teach={teach} />}
        {!streaming && (correction || natural) && <CorrectionCard correction={correction ?? null} natural={natural} original={original ?? ""} slips={slips} />}
        {!streaming && kannadaHint && (
          <Typography className="kn" variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {kannadaHint}
          </Typography>
        )}
        {!streaming && text && (
          <Stack direction="row" spacing={0.25} sx={{ mt: 0.75, ml: -0.75 }}>
            <IconButton component={motion.button} nativeButton whileTap={{ scale: 0.8 }} size="small" aria-label="Listen" onClick={() => void speak(teach ? `${text} ${teach.say_it}` : text, "en")} sx={{ color: "text.secondary" }}>
              <VolumeUpOutlined sx={{ fontSize: 19 }} />
            </IconButton>
            <CopyButton text={teach ? `${text}\n${teach.say_it}` : text} />
          </Stack>
        )}
      </Box>
    </Stack>
  );
}

/** Empty state: big gradient greeting and suggestion chips, like opening a new Gemini chat. */
export function Welcome({ chips, onPick }: { chips: { key: string; emoji: string; label: string; hint: string }[]; onPick: (key: string) => void }) {
  return (
    <Box sx={{ pt: { xs: 4, md: 9 }, pb: 3 }}>
      <Typography
        component="h1"
        sx={{
          fontSize: { xs: 34, md: 52 },
          fontWeight: 600,
          letterSpacing: "-0.02em",
          lineHeight: 1.15,
          background: "linear-gradient(90deg,#4285f4,#9b72cb 50%,#d96570)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          width: "fit-content",
          maxWidth: "100%",
        }}
      >
        Hello, let&apos;s talk
      </Typography>
      <Typography sx={{ fontSize: { xs: 26, md: 40 }, fontWeight: 500, lineHeight: 1.2, color: "text.disabled", mt: 0.5, letterSpacing: "-0.02em" }}>How can I help you speak better today?</Typography>
      <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 560 }}>
        Talk or type in English, ಕನ್ನಡ or తెలుగు. If you use Kannada or Telugu, I will teach you the English. When you make a mistake in English, I will correct it after I answer.
      </Typography>
      <Typography variant="overline" color="text.secondary" sx={{ display: "block", mt: 4, mb: 1.25 }}>
        Pick a topic, or just start talking
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {chips.map((c, i) => (
          <ButtonBase
            key={c.key}
            component={motion.button}
            nativeButton
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.02 * i, type: "spring", stiffness: 340, damping: 24 }}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => onPick(c.key)}
            title={c.hint}
            sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, minHeight: 44, px: 1.75, borderRadius: 999, bgcolor: "surfaceContainer", border: 1, borderColor: "divider", fontSize: 15, fontWeight: 600, textAlign: "left", "&:hover": { bgcolor: "surfaceContainerHigh", borderColor: "primary.main" }, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 } }}
          >
            <span aria-hidden>{c.emoji}</span>
            {c.label}
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}
