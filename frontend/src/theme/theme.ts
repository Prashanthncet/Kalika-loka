"use client";
import { createTheme } from "@mui/material/styles";

/**
 * Material Design 3 theme (tonal palette, state layers, pill buttons, 28/16/12 shape scale).
 * Seed hue: teal. Surfaces follow M3 "surface container" roles.
 */
declare module "@mui/material/styles" {
  interface Palette {
    surfaceContainerLow: string;
    surfaceContainer: string;
    surfaceContainerHigh: string;
    outlineVariant: string;
    primaryContainer: { main: string; contrastText: string };
    secondaryContainer: { main: string; contrastText: string };
    tertiaryContainer: { main: string; contrastText: string };
  }
  interface PaletteOptions {
    surfaceContainerLow?: string;
    surfaceContainer?: string;
    surfaceContainerHigh?: string;
    outlineVariant?: string;
    primaryContainer?: { main: string; contrastText: string };
    secondaryContainer?: { main: string; contrastText: string };
    tertiaryContainer?: { main: string; contrastText: string };
  }
}
declare module "@mui/material/Button" {
  interface ButtonPropsVariantOverrides {
    tonal: true;
  }
}

const font = '"Roboto Flex Variable", "Roboto", system-ui, -apple-system, "Segoe UI", sans-serif';

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  defaultColorScheme: "light",
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#1B6B5F", contrastText: "#FFFFFF" },
        primaryContainer: { main: "#A8F2E1", contrastText: "#00201B" },
        secondary: { main: "#4A635E", contrastText: "#FFFFFF" },
        secondaryContainer: { main: "#CCE8E1", contrastText: "#06201B" },
        tertiaryContainer: { main: "#CCE5FF", contrastText: "#001E31" },
        error: { main: "#BA1A1A" },
        background: { default: "#F5FBF8", paper: "#F5FBF8" },
        text: { primary: "#171D1B", secondary: "#3F4946" },
        divider: "#BEC9C5",
        outlineVariant: "#BEC9C5",
        surfaceContainerLow: "#EFF5F2",
        surfaceContainer: "#E9EFEC",
        surfaceContainerHigh: "#E3EAE6",
      },
    },
    dark: {
      palette: {
        primary: { main: "#8CD5C5", contrastText: "#00382F" },
        primaryContainer: { main: "#005046", contrastText: "#A8F2E1" },
        secondary: { main: "#B1CCC5", contrastText: "#1C3530" },
        secondaryContainer: { main: "#324B46", contrastText: "#CCE8E1" },
        tertiaryContainer: { main: "#2D4A60", contrastText: "#CCE5FF" },
        error: { main: "#FFB4AB" },
        background: { default: "#0E1513", paper: "#0E1513" },
        text: { primary: "#DEE4E1", secondary: "#BEC9C5" },
        divider: "#3F4946",
        outlineVariant: "#3F4946",
        surfaceContainerLow: "#161D1B",
        surfaceContainer: "#1B211F",
        surfaceContainerHigh: "#252B2A",
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: font,
    h1: { fontSize: "clamp(2.25rem, 1.6rem + 2.6vw, 3.5rem)", fontWeight: 400, lineHeight: 1.12 },
    h2: { fontSize: "clamp(1.75rem, 1.4rem + 1.4vw, 2.25rem)", fontWeight: 400, lineHeight: 1.2 },
    h3: { fontSize: "clamp(1.5rem, 1.3rem + 0.8vw, 1.75rem)", fontWeight: 400, lineHeight: 1.25 },
    h4: { fontSize: "1.375rem", fontWeight: 500, lineHeight: 1.3 },
    h5: { fontSize: "1.125rem", fontWeight: 500, lineHeight: 1.4 },
    h6: { fontSize: "1rem", fontWeight: 500, letterSpacing: "0.01em" },
    button: { textTransform: "none", fontWeight: 500, letterSpacing: "0.01em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { overflowX: "hidden" },
        "*:focus-visible": { outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": { "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important" } },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 100, minHeight: 40, paddingInline: 24, transition: "transform 120ms, background-color 200ms, box-shadow 200ms", "&:active": { transform: "scale(0.97)" } },
        sizeLarge: { minHeight: 48 },
      },
      variants: [
        {
          props: { variant: "tonal" },
          style: ({ theme }) => ({
            backgroundColor: theme.vars.palette.secondaryContainer.main,
            color: theme.vars.palette.secondaryContainer.contrastText,
            "&:hover": { filter: "brightness(0.96)" },
          }),
        },
      ],
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 48, minHeight: 48 } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 16,
          backgroundColor: theme.vars.palette.surfaceContainerLow,
        }),
      },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
    MuiTextField: { defaultProps: { variant: "outlined", fullWidth: true } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 4 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 28 } } },
    MuiToggleButton: {
      styleOverrides: { root: { borderRadius: 100, textTransform: "none", minHeight: 40 } },
    },
    MuiLinearProgress: { styleOverrides: { root: { height: 8, borderRadius: 4 } } },
  },
});
