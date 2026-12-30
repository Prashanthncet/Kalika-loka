"use client";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { learnerNumber, shortDate, type LearnerProfile } from "./theme";
import { usePC } from "./usePC";

export const CARD_RATIO = "1.85 / 1";

/** The torn-off end of the ticket: a scalloped edge with the name of the app running up it. */
export function Stub() {
  const PC = usePC();
  return (
    <Box aria-hidden sx={{ position: "relative", width: "15%", flexShrink: 0, bgcolor: PC.stub, overflow: "hidden" }}>
      {/* scallops: card-coloured half circles eating into the stub */}
      <Box sx={{ position: "absolute", inset: "0 auto 0 0", width: 8, zIndex: 1, background: `radial-gradient(circle at 0 50%, ${PC.card} 7px, transparent 7.5px) 0 0 / 8px 18px repeat-y` }} />
      <Box
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          animation: "al-ticker 9s linear infinite",
          "@keyframes al-ticker": { to: { transform: "translateY(-50%)" } },
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        {Array.from({ length: 8 }, (_, i) => (
          <Box key={i} component="span" sx={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: "clamp(11px, 4cqw, 16px)", fontWeight: 700, letterSpacing: "0.14em", color: PC.cream, py: "0.45em" }}>
            AKSHARA
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** Front of the learner card. Sizes follow the card's own width (container units). */
export function CardFront({ user }: { user: LearnerProfile }) {
  const PC = usePC();
  // shrink the name until its longest word fits beside the avatar
  const longest = Math.max(...user.name.split(/\s+/).map((w) => w.length), 1);
  const nameSize = `clamp(13px, ${Math.min(7.4, 72 / longest).toFixed(2)}cqw, 30px)`;
  return (
    <Box sx={{ display: "flex", width: "100%", height: "100%", borderRadius: "6cqw", overflow: "hidden", bgcolor: PC.card, color: PC.cream, boxShadow: `0 30px 60px -30px #000, inset 0 0 0 1px ${PC.cardEdge}` }}>
      <Box sx={{ flex: 1, minWidth: 0, position: "relative", display: "flex", alignItems: "center", gap: "5cqw", px: "6cqw" }}>
        <Box aria-hidden sx={{ position: "absolute", top: "5cqw", left: "5cqw", width: "clamp(18px, 6.5cqw, 26px)", height: "clamp(18px, 6.5cqw, 26px)", borderRadius: "28%", bgcolor: PC.cream, color: PC.card, display: "grid", placeItems: "center" }}>
          <Box component="span" className="serif" sx={{ fontSize: "clamp(13px, 4.6cqw, 18px)", lineHeight: 1 }}>
            A
          </Box>
        </Box>
        <Box aria-hidden sx={{ width: "23cqw", height: "23cqw", flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", background: `linear-gradient(145deg, ${PC.accent}, ${PC.terracotta})`, color: "#2a1205" }}>
          <Box component="span" className="serif" sx={{ fontSize: "12cqw", lineHeight: 1 }}>
            {[...user.name][0]?.toUpperCase()}
          </Box>
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="p" title={user.name} sx={{ fontSize: nameSize, fontWeight: 750, letterSpacing: "-0.02em", lineHeight: 1.15, overflowWrap: "anywhere", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden" }}>
            {user.name}
          </Typography>
          <Typography sx={{ fontSize: "clamp(12px, 3.6cqw, 14px)", color: PC.muted }}>
            Joined {shortDate(user.joinedAt)}
          </Typography>
        </Box>
        <Typography className="mono" sx={{ position: "absolute", right: "4cqw", bottom: "5cqw", fontSize: "clamp(11px, 3.1cqw, 13px)", color: PC.muted }}>
          LRN #{learnerNumber(user.id)}
        </Typography>
      </Box>
      <Stub />
    </Box>
  );
}
