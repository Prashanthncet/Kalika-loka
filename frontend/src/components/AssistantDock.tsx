"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { usePractice } from "@/lib/practice";
import { speak } from "./ListenButton";
import Mascot from "./Mascot";

const TIPS: [string, string][] = [
  ["/dashboard", "Hi, I'm Lumi! Start with today's three small steps. Ten minutes is enough."],
  ["/learn", "Pick a lesson. Short and regular beats long and rare."],
  ["/tutor", "Ask me anything. Try: why do we say I went, not I goed?"],
  ["/speak", "Tap Start voice conversation and just talk. I answer when you pause, and you can interrupt me any time."],
  ["/translate", "Speak or type in Kannada, Telugu or Hindi. I will teach you how to say it in English."],
  ["/interview", "Take your time. Start with I am, and add one real example."],
  ["/pronounce", "Listen first, then say it slowly. No scores here, just practice."],
  ["/write", "Paste a paragraph. I will polish it without changing your meaning."],
  ["/vocabulary", "A few words every day. Seeing a word often makes it stay."],
  ["/progress", "Look how far you have come. Small steps add up!"],
];
const tipFor = (path: string) => TIPS.find(([p]) => path.startsWith(p))?.[1] ?? "I'm here if you need me. Tap me for a tip!";

/** Lumi in the corner of large screens: shows a short tip for the current page, reads it aloud when tapped. Phones and tablets get Lumi inline instead, so nothing covers the content. */
export default function AssistantDock() {
  const path = usePathname();
  const { dock } = usePractice();
  const [bubble, setBubble] = useState<{ path: string; open: boolean }>({ path: "", open: false });
  const open = bubble.open && bubble.path === path;

  useEffect(() => {
    const show = setTimeout(() => setBubble({ path, open: true }), 900);
    const hide = setTimeout(() => setBubble({ path, open: false }), 10_000);
    return () => (clearTimeout(show), clearTimeout(hide));
  }, [path]);

  if (!dock) return null;
  const tip = tipFor(path);
  return (
    <Box sx={{ display: { xs: "none", lg: "flex" }, position: "fixed", right: 24, bottom: 16, zIndex: (t) => t.zIndex.appBar - 1, alignItems: "flex-end", gap: 1, pointerEvents: "none" }}>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, scale: 0.8, y: 8, originX: 1, originY: 1 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 380, damping: 26 }} style={{ pointerEvents: "auto" }}>
            <Box role="status" sx={{ position: "relative", maxWidth: 260, p: 1.75, pr: 5, mb: 5, borderRadius: "20px 20px 4px 20px", bgcolor: "background.paper", border: 1, borderColor: "divider", boxShadow: "0 12px 32px -12px rgba(91,63,214,0.45)" }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{tip}</Typography>
              <IconButton size="small" aria-label="Close tip" onClick={() => setBubble({ path, open: false })} sx={{ position: "absolute", top: 2, right: 2, minWidth: 44, minHeight: 44 }}>
                <CloseRounded fontSize="small" />
              </IconButton>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
      <ButtonBase
        aria-label="Lumi, your English buddy. Tap to hear a tip"
        onClick={() => {
          setBubble({ path, open: true });
          void speak(tip);
        }}
        sx={{ pointerEvents: "auto", borderRadius: "50%", transition: "transform 200ms cubic-bezier(.3,1.4,.5,1)", "&:hover": { transform: "scale(1.08) rotate(-3deg)" }, "&:active": { transform: "scale(0.94)" } }}
      >
        <Mascot size={96} />
      </ButtonBase>
    </Box>
  );
}
