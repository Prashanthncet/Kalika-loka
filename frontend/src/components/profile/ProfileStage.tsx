"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import KeyboardArrowDownRounded from "@mui/icons-material/KeyboardArrowDownRounded";
import RouteRounded from "@mui/icons-material/RouteRounded";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import StyleOutlined from "@mui/icons-material/StyleOutlined";
import TrendingUpRounded from "@mui/icons-material/TrendingUpRounded";
import { SectionArt } from "@/components/art/SectionArt";
import Backdrop from "./Backdrop";
import { CARD_RATIO, CardFront } from "./Card";
import RecapDialog from "./RecapDialog";
import { type LearnerProfile } from "./theme";
import { usePC } from "./usePC";

function Tile({ href, icon, label, sx }: { href: string; icon: React.ReactNode; label: string; sx: object }) {
  return (
    <ButtonBase component={Link} href={href} sx={{ ...sx, minHeight: 132, p: 2.25, flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between" }}>
      {icon}
      <Typography sx={{ fontWeight: 650, fontSize: 17 }}>{label}</Typography>
    </ButtonBase>
  );
}

export default function ProfileStage({ user }: { user: LearnerProfile }) {
  const PC = usePC();
  const [recap, setRecap] = useState(false);
  const close = useCallback(() => setRecap(false), []);
  const ring = { "&.Mui-focusVisible": { outline: `3px solid ${PC.accent}`, outlineOffset: 2 } };
  const tile = { ...ring, bgcolor: PC.tile, color: PC.cream, borderRadius: "22px", textAlign: "left", transition: "background-color 180ms, transform 180ms", "&:hover": { bgcolor: PC.stub }, "&:active": { transform: "scale(0.98)" } };

  return (
    <Box
      sx={{
        // full bleed on phones, a rounded panel beside the rail on larger screens
        mx: { xs: -2, sm: -3, md: 0 },
        mt: { xs: -1.5, md: 0 },
        mb: { xs: -4, md: 0 },
        borderRadius: { md: "28px" },
        overflow: "hidden",
        bgcolor: PC.stage,
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1.15fr) minmax(0, 1fr)" },
      }}
    >
      <Box component="h1" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
        Your learner card
      </Box>

      <Box sx={{ position: "relative", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: { xs: 3, sm: 5 }, pt: { xs: 4, lg: 6 }, pb: { xs: 2, lg: 6 }, overscrollBehaviorY: "contain" }}>
        <Backdrop />
        {/* pull the card down to turn it over */}
        <motion.div
          data-testid="card"
          drag="y"
          dragSnapToOrigin
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 0.55 }}
          onDragEnd={(_, info) => info.offset.y > 70 && setRecap(true)}
          style={{ width: "min(100%, 400px)", position: "relative", cursor: "grab" }}
        >
          <Box
            sx={{
              aspectRatio: CARD_RATIO,
              containerType: "inline-size",
              animation: "al-float 6s ease-in-out infinite alternate",
              "@keyframes al-float": { from: { transform: "rotate(-1.6deg) translateY(-4px)" }, to: { transform: "rotate(1.6deg) translateY(5px)" } },
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              userSelect: "none",
            }}
          >
            <CardFront user={user} />
          </Box>
        </motion.div>
        <ButtonBase onClick={() => setRecap(true)} sx={{ ...ring, position: "relative", mt: 2.5, minHeight: 56, px: 3, borderRadius: 99, flexDirection: "column", color: PC.muted }}>
          <Typography sx={{ fontSize: 13.5 }}>Swipe the card down, or tap here</Typography>
          <Box component={motion.span} animate={{ y: [0, 5, 0] }} transition={{ duration: 1.6, repeat: Infinity }} sx={{ display: "flex" }}>
            <KeyboardArrowDownRounded aria-hidden />
          </Box>
        </ButtonBase>
      </Box>

      <Box sx={{ position: "relative", minWidth: 0, bgcolor: PC.sheet, borderRadius: { xs: "32px 32px 0 0", lg: 0 }, p: { xs: 2, sm: 3, lg: 4 }, pb: 4, display: "flex", flexDirection: "column", justifyContent: "center", gap: 1.5 }}>
        <Typography component="h2" sx={{ color: PC.cream, fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em", mt: 0.5 }}>
          What do you want to do?
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.25 }}>
          <Tile href="/profile/settings" label="Open settings" icon={<SettingsOutlined aria-hidden />} sx={tile} />
          <Tile href="/progress" label="Learning stats" icon={<TrendingUpRounded aria-hidden />} sx={tile} />
        </Box>
        <ButtonBase component={Link} href="/mission" sx={{ ...tile, minHeight: 112, px: 2, justifyContent: "flex-start", gap: 2 }}>
          <Box aria-hidden sx={{ width: 112, flexShrink: 0 }}>
            <SectionArt name="path" />
          </Box>
          <Typography sx={{ fontWeight: 700, fontSize: 19 }}>Daily mission</Typography>
        </ButtonBase>

        <Typography component="h2" sx={{ color: PC.cream, fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em", mt: 1.5 }}>
          Akshara stuff
        </Typography>
        <ButtonBase onClick={() => setRecap(true)} sx={{ ...ring, position: "relative", overflow: "hidden", borderRadius: "22px", minHeight: 96, p: 2.25, flexDirection: "column", alignItems: "flex-start", justifyContent: "center", textAlign: "left", color: "#fffaf3", background: "linear-gradient(120deg, #a8521f, #7d5a16 55%, #2f5c42)" }}>
          <Typography sx={{ fontWeight: 750, fontSize: 18 }}>Your recap</Typography>
          <Typography sx={{ fontSize: 13.5 }}>Scratch your card and see your story</Typography>
        </ButtonBase>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.25 }}>
          <ButtonBase component={Link} href="/path" sx={{ ...tile, minHeight: 56, px: 2, gap: 1.25, justifyContent: "flex-start" }}>
            <RouteRounded aria-hidden fontSize="small" />
            <Typography sx={{ fontWeight: 600, fontSize: 15 }}>My path</Typography>
          </ButtonBase>
          <ButtonBase component={Link} href="/vocabulary" sx={{ ...tile, minHeight: 56, px: 2, gap: 1.25, justifyContent: "flex-start" }}>
            <StyleOutlined aria-hidden fontSize="small" />
            <Typography sx={{ fontWeight: 600, fontSize: 15 }}>Flashcards</Typography>
          </ButtonBase>
        </Box>
      </Box>

      <RecapDialog open={recap} user={user} onClose={close} />
    </Box>
  );
}
