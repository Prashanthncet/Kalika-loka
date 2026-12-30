"use client";
import Box from "@mui/material/Box";

/** Dot grid with huge, very faint letters drifting behind the card. Decoration only. */
export default function Backdrop() {
  return (
    <Box aria-hidden sx={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <Box sx={{ position: "absolute", inset: 0, background: "radial-gradient(rgba(27,21,17,.06) 1px, transparent 1.4px) 0 0 / 22px 22px", ".dark &": { background: "radial-gradient(rgba(244,238,228,.09) 1px, transparent 1.4px) 0 0 / 22px 22px" } }} />
      <Box
        sx={{
          position: "absolute",
          top: "-25%",
          right: "-4%",
          display: "flex",
          gap: "2px",
          transform: "rotate(8deg)",
          animation: "al-drift 26s linear infinite alternate",
          "@keyframes al-drift": { to: { transform: "rotate(8deg) translateY(-18%)" } },
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        {["AKSHARA AKSHARA", "ಅಕ್ಷರ ಲೋಕ ಅಕ್ಷರ"].map((t, i) => (
          <Box key={t} component="span" sx={{ writingMode: "vertical-rl", whiteSpace: "nowrap", fontSize: { xs: 110, md: 150 }, fontWeight: 800, lineHeight: 1, color: "rgba(27,21,17,.04)", ".dark &": { color: "rgba(244,238,228,.045)" }, mt: i ? "120px" : 0 }}>
            {t}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
