"use client";
import Box from "@mui/material/Box";

/**
 * Re-mounts on every navigation, so each page eases in (enter-only: exit animations are unreliable in the App Router).
 * Desktop: the editorial rise (fade + 14px up), as before. Phones: Material 3 fade-through (fade + slight scale from
 * the top). CSS keyframes (defined in theme.ts) with `backwards` fill, so no transform lingers once the page is in and
 * position: fixed children (toasts, bars) stay pinned to the viewport. Reduced motion: the global rule in theme.ts.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        transformOrigin: "50% 0",
        animation: {
          xs: "kl-fade-through 300ms cubic-bezier(0.2, 0, 0, 1) backwards",
          md: "kl-rise 400ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
        },
      }}
    >
      {children}
    </Box>
  );
}
