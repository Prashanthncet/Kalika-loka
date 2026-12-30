"use client";
import { useColorScheme } from "@mui/material/styles";
import { PC as PC_DARK } from "./theme";

type PCPalette = Record<keyof typeof PC_DARK, string>;

/** Light-mode profile palette: a warm paper "stage" instead of the night-time espresso one. Same keys as PC. */
const PC_LIGHT: PCPalette = {
  stage: "#f3ead9",
  card: "#fcf5e9",
  cardEdge: "rgba(27,21,17,0.14)",
  stub: "#ead9c0",
  sheet: "#f8f1e5",
  tile: "#efe4d2",
  cream: "#1b1511",
  muted: "#6b5d50",
  accent: "#b45f2b",
  terracotta: "#9a4f22",
  green: "#3c8a57",
};

/** The profile palette for the mode on screen now. Canvas code (Scratch/Stories) reads real colours from this. */
export function usePC(): PCPalette {
  const { mode, systemMode } = useColorScheme();
  const dark = ((mode === "system" ? systemMode : mode) ?? "light") === "dark";
  return dark ? PC_DARK : PC_LIGHT;
}
