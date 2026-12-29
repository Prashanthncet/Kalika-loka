"use client";
import { createTheme } from "@mui/material/styles";

/**
 * Akshara Loka editorial theme. Warm paper, ink headlines with a serif-italic accent (Instrument Serif),
 * terracotta for action, hairline dividers. Built on MUI so every page and component picks it up.
 * Dark mode is "espresso": the same warmth after sunset.
 *
 * Palette roles kept from the original M3 theme (primaryContainer, surfaceContainer*, outlineVariant) so
 * existing pages keep working; they are remapped to the editorial colours.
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
    paperRaised: string;
    ink: string;
    sage: { main: string; soft: string };
    espresso: string;
  }
  interface PaletteOptions {
    surfaceContainerLow?: string;
    surfaceContainer?: string;
    surfaceContainerHigh?: string;
    outlineVariant?: string;
    primaryContainer?: { main: string; contrastText: string };
    secondaryContainer?: { main: string; contrastText: string };
    tertiaryContainer?: { main: string; contrastText: string };
    paperRaised?: string;
    ink?: string;
    sage?: { main: string; soft: string };
    espresso?: string;
  }
}
declare module "@mui/material/Button" {
  interface ButtonPropsVariantOverrides {
    tonal: true;
  }
}

export const fonts = {
  sans: '"Geist Variable", "Noto Sans Kannada Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
  serif: '"Instrument Serif", "Noto Sans Kannada Variable", Georgia, serif',
  mono: '"Geist Mono Variable", ui-monospace, Consolas, monospace',
  kannada: '"Noto Sans Kannada Variable", "Geist Variable", sans-serif',
};

/** Editorial palette (same family as the portfolio). */
export const ed = {
  cream: "#f4eee4",
  paper: "#fbf8f2",
  sand: "#ebe2d4",
  ink: "#1b1511",
  ink2: "#5c5249",
  ink3: "#8b8178",
  line: "#e0d6c7",
  ac: "#b45f2b",
  ac2: "#e29358",
  esp: "#24160f",
  esp2: "#3a2519",
  sage: "#4f7a5a",
  sageSoft: "#dfe8d9",
};

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/*
 * Phone layer (Material 3). Everything below `md` (phones and portrait tablets) gets M3 sizes; desktop is untouched.
 * PHONE = below md (900px), XS = below sm (600px). NAV = height of the M3 navigation bar (components/mobile/NavBar).
 */
const PHONE = "@media (max-width:899.95px)";
const XS = "@media (max-width:599.95px)";
const NAV = "max(80px, calc(64px + env(safe-area-inset-bottom)))";
const M3_EMPHASIZED_DECEL = "cubic-bezier(0.05, 0.7, 0.1, 1)";

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  defaultColorScheme: "light",
  colorSchemes: {
    light: {
      palette: {
        primary: { main: ed.ac, dark: "#9a4f22", light: ed.ac2, contrastText: "#fffaf3" },
        primaryContainer: { main: "#f3dcc4", contrastText: "#4a240c" },
        secondary: { main: ed.ink, contrastText: ed.cream },
        secondaryContainer: { main: ed.sand, contrastText: ed.ink },
        tertiaryContainer: { main: ed.sageSoft, contrastText: "#203a28" },
        success: { main: ed.sage },
        warning: { main: "#c58a1c" },
        error: { main: "#b3261e" },
        info: { main: "#3f6e8c" },
        background: { default: ed.cream, paper: ed.paper },
        text: { primary: ed.ink, secondary: ed.ink2, disabled: ed.ink3 },
        divider: ed.line,
        outlineVariant: ed.line,
        surfaceContainerLow: ed.paper,
        surfaceContainer: "#f1e9dc",
        surfaceContainerHigh: ed.sand,
        paperRaised: "#fffdf9",
        ink: ed.ink,
        sage: { main: ed.sage, soft: ed.sageSoft },
        espresso: ed.esp,
      },
    },
    dark: {
      palette: {
        primary: { main: ed.ac2, dark: ed.ac, light: "#f0b487", contrastText: "#2a140a" },
        primaryContainer: { main: "#5a2e14", contrastText: "#f8dcc4" },
        secondary: { main: ed.cream, contrastText: ed.ink },
        secondaryContainer: { main: "#3a2a20", contrastText: "#f1e6d8" },
        tertiaryContainer: { main: "#2c3b2e", contrastText: "#d6e6d0" },
        success: { main: "#8fb998" },
        warning: { main: "#e2b45a" },
        error: { main: "#ffb4ab" },
        info: { main: "#9cc3dc" },
        background: { default: "#170f0a", paper: "#21160f" },
        text: { primary: "#f4eee4", secondary: "#cdbdaa", disabled: "#8b7d6e" },
        divider: "#3b2b20",
        outlineVariant: "#3b2b20",
        surfaceContainerLow: "#21160f",
        surfaceContainer: "#291b13",
        surfaceContainerHigh: "#332319",
        paperRaised: "#2a1c14",
        ink: "#f4eee4",
        sage: { main: "#8fb998", soft: "#2c3b2e" },
        espresso: "#0f0906",
      },
    },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: fonts.sans,
    // phones: M3 headline scale (headline large 32/40, medium 28/36, small 24/32, title large 22/28)
    h1: { fontSize: "clamp(2.4rem, 1.5rem + 3.6vw, 4.2rem)", fontWeight: 800, lineHeight: 0.98, letterSpacing: "-0.045em", [PHONE]: { fontSize: "2rem", lineHeight: 1.25, letterSpacing: "-0.035em" } },
    h2: { fontSize: "clamp(1.9rem, 1.35rem + 2vw, 2.9rem)", fontWeight: 800, lineHeight: 1.02, letterSpacing: "-0.04em", [PHONE]: { fontSize: "1.75rem", lineHeight: 1.2857, letterSpacing: "-0.03em" } },
    h3: { fontSize: "clamp(1.45rem, 1.2rem + 0.9vw, 1.85rem)", fontWeight: 750, lineHeight: 1.12, letterSpacing: "-0.03em", [PHONE]: { fontSize: "1.5rem", lineHeight: 1.3333 } },
    h4: { fontSize: "1.35rem", fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.02em", [PHONE]: { fontSize: "1.375rem", lineHeight: 1.2727 } },
    h5: { fontSize: "1.1rem", fontWeight: 650, lineHeight: 1.3, letterSpacing: "-0.01em" },
    h6: { fontSize: "1rem", fontWeight: 650, letterSpacing: "-0.005em" },
    subtitle1: { fontSize: "1.02rem", lineHeight: 1.6 },
    body1: { fontSize: "1rem", lineHeight: 1.65 },
    body2: { fontSize: "0.92rem", lineHeight: 1.6 },
    overline: { fontSize: "0.7rem", fontWeight: 650, letterSpacing: "0.22em", lineHeight: 1.6 },
    caption: { fontSize: "0.78rem", lineHeight: 1.5 },
    button: { textTransform: "none", fontWeight: 650, letterSpacing: "-0.005em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: (t) => ({
        "html, body": { WebkitFontSmoothing: "antialiased", textRendering: "optimizeLegibility" },
        body: {
          overflowX: "hidden",
          backgroundImage:
            "radial-gradient(1200px 600px at 85% -10%, rgba(226,147,88,.10), transparent 60%), radial-gradient(900px 500px at -10% 110%, rgba(79,122,90,.07), transparent 60%)",
          backgroundAttachment: "fixed",
        },
        "::selection": { background: "rgba(180,95,43,.22)" },
        "*:focus-visible": { outline: `2px solid ${t.vars?.palette.primary.main ?? ed.ac}`, outlineOffset: 2 },
        ".serif, em.serif": { fontFamily: fonts.serif, fontStyle: "italic", fontWeight: 400, letterSpacing: "-0.01em" },
        ".mono": { fontFamily: fonts.mono },
        ".kn, [lang='kn']": { fontFamily: fonts.kannada },
        ".te, [lang='te']": { fontFamily: '"Noto Sans Telugu", "Nirmala UI", "Gautami", "Geist Variable", sans-serif' },
        ".hi, [lang='hi']": { fontFamily: '"Noto Sans Devanagari", "Nirmala UI", "Mangal", "Geist Variable", sans-serif' },
        "h1 em, h2 em, h3 em": { fontFamily: fonts.serif, fontStyle: "italic", fontWeight: 400, letterSpacing: "-0.015em", color: t.vars?.palette.primary.main },
        "::-webkit-scrollbar": { width: 10, height: 10 },
        "::-webkit-scrollbar-thumb": { background: "rgba(139,129,120,.35)", borderRadius: 10, border: "3px solid transparent", backgroundClip: "content-box" },
        "@media (prefers-reduced-motion: reduce)": { "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important" } },
        // page transitions (app/(student)/template.tsx) and the M3 sheet entrance
        "@keyframes kl-rise": { from: { opacity: 0, transform: "translateY(14px)" }, to: { opacity: 1, transform: "none" } },
        "@keyframes kl-fade-through": { from: { opacity: 0, transform: "scale(0.985)" }, to: { opacity: 1, transform: "none" } },
        "@keyframes kl-sheet-up": { from: { transform: "translateY(100%)" }, to: { transform: "none" } },
        [PHONE]: {
          // the sticky top app bar must not hide anchors or focused fields
          html: { scrollPaddingTop: 72, scrollPaddingBottom: `calc(${NAV} + 16px)` },
          // card inside a card: no second outline; the inner one becomes an M3 filled (tonal) card. Uses variables so
          // a card with its own colour (espresso, accent) keeps it.
          ":where(.MuiCard-root) .MuiCard-root": {
            "--kl-card-bg": t.vars?.palette.surfaceContainer,
            "--kl-card-line": "transparent",
            "--kl-card-shadow": "none",
          },
        },
      }),
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 100,
          minHeight: 42,
          paddingInline: 22,
          transition: `transform 160ms ${EASE}, background-color 200ms, box-shadow 200ms, border-color 200ms`,
          "&:active": { transform: "scale(0.97)" },
        },
        sizeLarge: { minHeight: 50, paddingInline: 28, fontSize: "1rem" },
        sizeSmall: { minHeight: 34, paddingInline: 14, [PHONE]: { minHeight: 40 } },
        outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider, color: theme.vars.palette.text.primary, "&:hover": { borderColor: theme.vars.palette.text.secondary, background: "transparent" } }),
      },
      variants: [
        {
          props: { variant: "contained", color: "secondary" },
          style: ({ theme }) => ({ "&:hover": { backgroundColor: theme.vars.palette.text.secondary } }),
        },
        {
          props: { variant: "tonal" },
          style: ({ theme }) => ({
            backgroundColor: theme.vars.palette.secondaryContainer.main,
            color: theme.vars.palette.secondaryContainer.contrastText,
            "&:hover": { backgroundColor: theme.vars.palette.surfaceContainerHigh, filter: "brightness(0.97)" },
          }),
        },
      ],
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 20,
          backgroundColor: `var(--kl-card-bg, ${theme.vars.palette.surfaceContainerLow})`,
          border: `1px solid var(--kl-card-line, ${theme.vars.palette.divider})`,
          boxShadow: "var(--kl-card-shadow, 0 24px 48px -36px rgba(60,35,15,.35))",
          transition: `box-shadow 240ms ${EASE}, transform 240ms ${EASE}, border-color 200ms`,
        }),
      },
    },
    MuiCardActionArea: { styleOverrides: { root: { borderRadius: 20 } } },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 18 }, root: { backgroundImage: "none" } } },
    MuiTextField: { defaultProps: { variant: "outlined", fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 14,
          backgroundColor: theme.vars.palette.paperRaised,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: theme.vars.palette.divider },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: theme.vars.palette.text.secondary },
        }),
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 100, fontWeight: 600, "&.MuiChip-clickable": { [PHONE]: { height: 36 } } },
        outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
      },
    },
    MuiDialog: {
      styleOverrides: {
        // phones: every dialog is an M3 bottom sheet (full width, 28px top corners, drag handle, slides up)
        container: { [XS]: { alignItems: "flex-end" } },
        paper: ({ theme }) => ({
          borderRadius: 24,
          [XS]: {
            "&:not(.MuiDialog-paperFullScreen)": {
              margin: 0,
              width: "100%",
              maxWidth: "100%",
              maxHeight: "92dvh",
              borderRadius: "28px 28px 0 0",
              paddingTop: 16,
              paddingBottom: "env(safe-area-inset-bottom)",
              backgroundColor: theme.vars.palette.surfaceContainerLow,
              animation: `kl-sheet-up 360ms ${M3_EMPHASIZED_DECEL}`,
              "&::before": { content: '""', position: "absolute", top: 10, left: "50%", width: 32, height: 4, marginLeft: "-16px", borderRadius: 4, backgroundColor: theme.vars.palette.text.disabled, opacity: 0.6 },
              "& .MuiDialogActions-root": { padding: "12px 16px 16px", gap: 8, flexWrap: "wrap" },
            },
          },
        }),
      },
    },
    // phones: notices sit above the navigation bar
    MuiSnackbar: {
      styleOverrides: {
        root: {
          [PHONE]: {
            "&.MuiSnackbar-anchorOriginBottomCenter, &.MuiSnackbar-anchorOriginBottomLeft, &.MuiSnackbar-anchorOriginBottomRight": { bottom: `calc(${NAV} + 12px)`, left: 16, right: 16 },
          },
        },
      },
    },
    MuiSnackbarContent: { styleOverrides: { root: { [PHONE]: { borderRadius: 12, minHeight: 48 } } } },
    // phones: menus and popovers sized for touch
    MuiMenu: { styleOverrides: { paper: { [PHONE]: { minWidth: 200, borderRadius: 16 } }, list: { [PHONE]: { paddingBlock: 8 } } } },
    MuiMenuItem: { styleOverrides: { root: { [PHONE]: { minHeight: 48, fontSize: "0.95rem" } } } },
    MuiPopover: { styleOverrides: { paper: { [PHONE]: { maxWidth: "calc(100% - 32px)" } } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 14, alignItems: "center" } } },
    MuiToggleButtonGroup: { styleOverrides: { root: { gap: 6, flexWrap: "wrap" }, grouped: { border: "1px solid !important", borderRadius: "100px !important" } } },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 100,
          textTransform: "none",
          minHeight: 38,
          paddingInline: 16,
          [PHONE]: { minHeight: 40 },
          fontWeight: 600,
          borderColor: `${theme.vars.palette.divider} !important`,
          color: theme.vars.palette.text.secondary,
          "&.Mui-selected, &.Mui-selected:hover": { backgroundColor: theme.vars.palette.ink, color: theme.vars.palette.background.default },
        }),
      },
    },
    MuiTabs: { styleOverrides: { indicator: { height: 2, borderRadius: 2 } } },
    MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 650, minHeight: 48 } } },
    MuiLinearProgress: {
      styleOverrides: {
        root: ({ theme }) => ({ height: 6, borderRadius: 6, backgroundColor: theme.vars.palette.surfaceContainerHigh }),
        bar: { borderRadius: 6 },
      },
    },
    MuiTooltip: { styleOverrides: { tooltip: { borderRadius: 10, fontSize: "0.78rem", fontWeight: 500 } } },
    MuiDivider: { styleOverrides: { root: ({ theme }) => ({ borderColor: theme.vars.palette.divider }) } },
  },
});
