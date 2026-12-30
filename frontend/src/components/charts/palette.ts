"use client";
import { useColorScheme } from "@mui/material/styles";

/**
 * Validated categorical + status palette for the admin charts (from the dataviz skill's default
 * theme: ran through scripts/validate_palette.js). Slots are used in fixed order, never cycled.
 * Single-hue magnitude charts use the brand brown (theme.palette.primary.main) instead of these.
 */
export const VIZ = {
  light: {
    categorical: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
    good: "#0aac23",
    warning: "#fbb315",
    serious: "#f18a59",
    critical: "#dc3c3d",
  },
  dark: {
    categorical: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"],
    good: "#53c556",
    warning: "#e2b45a",
    serious: "#f18a59",
    critical: "#ff6b6b",
  },
};

/** The palette for whatever mode is on screen now (follows the admin theme toggle and OS setting). */
export function useViz() {
  const { mode, systemMode } = useColorScheme();
  const m = (mode === "system" ? systemMode : mode) ?? "light";
  const dark = m === "dark";
  return { dark, ...(dark ? VIZ.dark : VIZ.light) };
}
