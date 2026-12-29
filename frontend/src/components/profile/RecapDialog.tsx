"use client";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseRounded from "@mui/icons-material/CloseRounded";
import Backdrop from "./Backdrop";
import { CARD_RATIO, CardFront } from "./Card";
import CardBack, { type Stage } from "./Scratch";
import Stories from "./Stories";
import { PC, type LearnerProfile, type Recap } from "./theme";

type Phase = "front" | Stage | "leaving" | "story";

const face = { position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

function Flow({ user, onClose }: { user: LearnerProfile; onClose: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("front");
  const [flipped, setFlipped] = useState(false); // the turn has finished
  const [recap, setRecap] = useState<Recap | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Load while the learner is scratching.
  useEffect(() => {
    let live = true;
    fetch("/api/v1/me/recap")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: Recap) => live && setRecap(j))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [attempt]);

  useEffect(() => {
    const next: Partial<Record<Phase, [Phase, number]>> = {
      front: ["scratch", reduce ? 0 : 450],
      scan: ["verified", 1500],
      verified: ["leaving", 1200],
      leaving: ["story", reduce ? 0 : 450],
    };
    const step = next[phase];
    if (!step) return;
    const t = setTimeout(() => setPhase(step[0]), step[1]);
    return () => clearTimeout(t);
  }, [phase, reduce]);

  const cleared = useCallback(() => setPhase("scan"), []);

  if (phase === "story") {
    if (recap) return <Stories recap={recap} user={user} onClose={onClose} />;
    return (
      <Box sx={{ height: "100%", display: "grid", placeContent: "center", justifyItems: "center", gap: 2, p: 3, textAlign: "center", color: PC.cream }}>
        {failed ? (
          <>
            <Typography role="alert">Your recap could not be loaded. Check your connection.</Typography>
            <Button
              variant="contained"
              sx={{ minHeight: 44 }}
              onClick={() => {
                setFailed(false);
                setAttempt((a) => a + 1);
              }}
            >
              Try again
            </Button>
            <Button onClick={onClose} sx={{ minHeight: 44, color: PC.cream }}>
              Back to my card
            </Button>
          </>
        ) : (
          <CircularProgress aria-label="Loading your recap" sx={{ color: PC.accent }} />
        )}
      </Box>
    );
  }

  const turned = phase !== "front";
  const stage: Stage = phase === "scan" ? "scan" : phase === "verified" || phase === "leaving" ? "verified" : "scratch";
  return (
    <Box sx={{ position: "relative", height: "100%", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: 3 }}>
      <Backdrop />
      <IconButton onClick={onClose} aria-label="Close" sx={{ position: "absolute", top: "calc(env(safe-area-inset-top) + 12px)", right: 12, width: 44, height: 44, color: PC.cream }}>
        <CloseRounded />
      </IconButton>
      <motion.div
        animate={phase === "leaving" && !reduce ? { x: "110vw", rotate: 9 } : { x: 0, rotate: 0 }}
        transition={{ duration: 0.45, ease: "easeIn" }}
        style={{ width: "min(100%, 380px)", aspectRatio: CARD_RATIO, containerType: "inline-size", position: "relative" }}
      >
        <Box sx={{ position: "absolute", inset: 0, perspective: "900px" }}>
          <motion.div
            initial={{ rotateY: 0, y: -90 }}
            animate={{ rotateY: turned ? 180 : 0, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.8, ease: [0.45, 0, 0.2, 1] }}
            onAnimationComplete={() => turned && setFlipped(true)}
            style={{ position: "relative", width: "100%", height: "100%", transformStyle: "preserve-3d" }}
          >
            <Box aria-hidden sx={{ ...face, visibility: flipped ? "hidden" : "visible" }}>
              <CardFront user={user} />
            </Box>
            <Box sx={{ ...face, transform: "rotateY(180deg)" }}>
              <CardBack user={user} stage={stage} onCleared={cleared} />
            </Box>
          </motion.div>
        </Box>
      </motion.div>
      <Box sx={{ position: "relative", minHeight: 120, mt: 3, display: "grid", justifyItems: "center", alignContent: "start", gap: 1 }}>
        {phase === "scratch" && (
          <>
            <Typography className="serif" sx={{ fontSize: 32, color: PC.cream }}>
              scratch!
            </Typography>
            <Button onClick={cleared} sx={{ minHeight: 44, color: PC.muted }}>
              Reveal without scratching
            </Button>
          </>
        )}
        <Box role="status" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
          {phase === "scan" ? "Scanning your card" : phase === "verified" ? "Verified" : ""}
        </Box>
      </Box>
    </Box>
  );
}

/** Full-screen: the card turns over, you scratch it, it is checked, then your recap plays. */
export default function RecapDialog({ open, user, onClose }: { open: boolean; user: LearnerProfile; onClose: () => void }) {
  return (
    <Dialog fullScreen open={open} onClose={onClose} slotProps={{ paper: { "aria-label": "Your recap", sx: { bgcolor: PC.stage, backgroundImage: "none", height: "100dvh", overflow: "hidden", m: 0 } } }}>
      <Flow user={user} onClose={onClose} />
    </Dialog>
  );
}
