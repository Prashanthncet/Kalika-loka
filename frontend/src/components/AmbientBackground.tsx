"use client";
import Box from "@mui/material/Box";

/** Soft colour blobs that drift slowly behind the app. Clipped to the viewport so they never add scroll width; still for reduced motion. */
export default function AmbientBackground() {
  const blob = (sx: object) => (
    <Box sx={{ position: "absolute", borderRadius: "50%", filter: "blur(70px)", opacity: { xs: 0.5, md: 0.7 }, willChange: "transform", "@media (prefers-reduced-motion: reduce)": { animation: "none !important" }, ...sx }} />
  );
  return (
    <Box
      aria-hidden
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        overflow: "clip",
        pointerEvents: "none",
        "--b1": "rgba(139,92,246,0.22)",
        "--b2": "rgba(255,176,32,0.20)",
        "--b3": "rgba(18,194,160,0.18)",
        ".dark &": { "--b1": "rgba(139,92,246,0.28)", "--b2": "rgba(255,150,60,0.10)", "--b3": "rgba(18,194,160,0.12)" },
        "@keyframes drift1": { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(60px,40px) scale(1.12)" } },
        "@keyframes drift2": { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(-70px,50px) scale(1.15)" } },
        "@keyframes drift3": { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(40px,-60px) scale(1.1)" } },
      }}
    >
      {blob({ width: 420, height: 420, top: -120, left: "8%", bgcolor: "var(--b1)", animation: "drift1 22s ease-in-out infinite" })}
      {blob({ width: 360, height: 360, top: "30%", right: -100, bgcolor: "var(--b2)", animation: "drift2 26s ease-in-out infinite" })}
      {blob({ width: 380, height: 380, bottom: -140, left: "30%", bgcolor: "var(--b3)", animation: "drift3 30s ease-in-out infinite" })}
    </Box>
  );
}
