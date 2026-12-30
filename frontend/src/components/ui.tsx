"use client";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CircularProgress from "@mui/material/CircularProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import { motion } from "motion/react";
import type { ApiError } from "@/lib/client";

/* ───────────────────────── Editorial building blocks ─────────────────────────
 * The look: an eyebrow (small spaced caps), a heavy headline with a serif-italic accent,
 * paper panels with hairlines, terracotta for the one action that matters.
 */

/** Small spaced-out label above a headline. */
export function Eyebrow({ children, color = "primary.main", sx }: { children: React.ReactNode; color?: string; sx?: SxProps<Theme> }) {
  return (
    <Typography variant="overline" component="p" sx={{ color, display: "block", ...((sx as object) ?? {}) }}>
      {children}
    </Typography>
  );
}

/** Heavy headline; `accent` renders in serif italic terracotta. */
export function Title({ children, accent, variant = "h2", component, sx }: { children?: React.ReactNode; accent?: React.ReactNode; variant?: "h1" | "h2" | "h3" | "h4"; component?: React.ElementType; sx?: SxProps<Theme> }) {
  return (
    <Typography variant={variant} component={component ?? variant} sx={sx}>
      {children}
      {children && accent ? " " : null}
      {accent && <em>{accent}</em>}
    </Typography>
  );
}

/**
 * Page header: eyebrow, title with optional accent, subtitle, actions on the right.
 * `art` (e.g. `<SectionArt name="talk" />`) sits on the right on desktop (~200px tall) and as a small
 * picture beside the title on phones; actions then move under the subtitle.
 */
export function PageHeader({ title, accent, eyebrow, subtitle, action, art }: { title: string; accent?: string; eyebrow?: string; subtitle?: React.ReactNode; action?: React.ReactNode; art?: React.ReactNode }) {
  if (art) {
    const rows = (wide: boolean) => ['"head art"', subtitle ? (wide ? '"sub art"' : '"sub sub"') : "", action ? (wide ? '"act art"' : '"act act"') : ""].filter(Boolean).join(" ");
    return (
      <Box
        component={motion.div}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0,1fr) auto",
          gridTemplateAreas: { xs: rows(false), md: rows(true) },
          gridTemplateRows: { md: `1fr${subtitle ? " auto" : ""}${action ? " auto" : ""}` },
          columnGap: { xs: 1.5, sm: 3, md: 6 },
          rowGap: { xs: 1.5, md: 1.5 },
          alignItems: "end",
          mb: { xs: 3, md: 4 },
          mt: { xs: 0.5, md: 0 },
        }}
      >
        <Stack spacing={1.25} sx={{ gridArea: "head", minWidth: 0, alignSelf: { xs: "center", md: "end" } }}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <Title variant="h2" component="h1" accent={accent}>
            {title}
          </Title>
        </Stack>
        {subtitle && (
          <Typography color="text.secondary" sx={{ gridArea: "sub", maxWidth: 620, fontSize: { xs: 15, md: 16 } }}>
            {subtitle}
          </Typography>
        )}
        {action && <Box sx={{ gridArea: "act", justifySelf: "start", mt: { md: 0.5 } }}>{action}</Box>}
        <Box
          component={motion.div}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden
          sx={{ gridArea: "art", alignSelf: { xs: "center", md: "end" }, width: { xs: 112, sm: 150, md: 228, lg: 252 }, aspectRatio: "6 / 5", mr: { xs: -1, md: 0 }, pointerEvents: "none" }}
        >
          {art}
        </Box>
      </Box>
    );
  }
  return (
    <Stack component={motion.div} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} direction={{ xs: "column", md: "row" }} spacing={2.5} sx={{ justifyContent: "space-between", alignItems: { md: "flex-end" }, mb: { xs: 3, md: 4.5 }, mt: { xs: 1, md: 1.5 } }}>
      <Stack spacing={1.25} sx={{ minWidth: 0 }}>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Title variant="h2" component="h1" accent={accent}>
          {title}
        </Title>
        {subtitle && (
          <Typography color="text.secondary" sx={{ maxWidth: 620, fontSize: { xs: 15, md: 16 } }}>
            {subtitle}
          </Typography>
        )}
      </Stack>
      {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
    </Stack>
  );
}

/** Paper panel with a hairline border. `tone="espresso"` for a dark feature panel. */
export function Panel({ children, tone = "paper", sx, pad = 3 }: { children: React.ReactNode; tone?: "paper" | "sand" | "espresso" | "accent"; sx?: SxProps<Theme>; pad?: number }) {
  const tones: Record<string, SxProps<Theme>> = {
    paper: {},
    sand: { bgcolor: "surfaceContainer" },
    // Feature panel: warm light surface in light mode, the original dark espresso in dark mode.
    espresso: { bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", borderColor: "transparent", "& .MuiTypography-root": { color: "inherit" }, ".dark &": { bgcolor: "espresso", color: "#f4eee4" } },
    accent: { bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText", borderColor: "transparent" },
  };
  return <Card sx={{ p: { xs: Math.max(2, pad - 0.5), sm: pad }, position: "relative", overflow: "hidden", ...(tones[tone] as object), ...((sx as object) ?? {}) }}>{children}</Card>;
}

/** Big number with a serif caption. */
export function Stat({ value, label, hint }: { value: React.ReactNode; label: string; hint?: string }) {
  return (
    <Box>
      <Typography sx={{ fontSize: { xs: 30, md: 36 }, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1 }}>{value}</Typography>
      <Typography className="serif" sx={{ fontSize: 17, color: "text.secondary", mt: 0.5 }}>
        {label}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.disabled">
          {hint}
        </Typography>
      )}
    </Box>
  );
}

/** Rounded tag. */
export function Tag({ children, tone = "line", sx }: { children: React.ReactNode; tone?: "line" | "ink" | "accent" | "sage"; sx?: SxProps<Theme> }) {
  const t: Record<string, SxProps<Theme>> = {
    line: { border: 1, borderColor: "divider", color: "text.secondary" },
    ink: { bgcolor: "ink", color: "background.default" },
    accent: { bgcolor: "primaryContainer.main", color: "primaryContainer.contrastText" },
    sage: { bgcolor: "sage.soft", color: "sage.main" },
  };
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1.25, height: 26, borderRadius: 100, fontSize: 12.5, fontWeight: 650, whiteSpace: "nowrap", ...(t[tone] as object), ...((sx as object) ?? {}) }}>
      {children}
    </Box>
  );
}

/** A link card for features: icon, title, one line, arrow. */
export function FeatureTile({ href, icon, title, text, tone = "paper", index = 0 }: { href: string; icon?: React.ReactNode; title: string; text?: string; tone?: "paper" | "espresso" | "accent"; index?: number }) {
  // "espresso" and "accent" are both warm feature tiles (light in light mode); espresso also goes dark in dark mode.
  const feature = tone === "espresso" || tone === "accent";
  const darkOverride = tone === "espresso" ? { ".dark &": { bgcolor: "espresso", color: "#f4eee4" } } : {};
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      sx={{ height: "100%" }}
    >
      <Card
        component={Link}
        href={href}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          p: 2.5,
          textDecoration: "none",
          color: feature ? "primaryContainer.contrastText" : "text.primary",
          bgcolor: feature ? "primaryContainer.main" : undefined,
          borderColor: feature ? "transparent" : undefined,
          ...darkOverride,
          "&:hover": { boxShadow: "0 30px 60px -36px rgba(60,35,15,.55)", "& .tile-arrow": { transform: "translate(3px,-3px)", color: "primary.main" } },
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <Box sx={{ width: 42, height: 42, borderRadius: "13px", display: "grid", placeItems: "center", bgcolor: feature ? "rgba(0,0,0,.06)" : "surfaceContainer", color: "primary.main", ...(tone === "espresso" ? { ".dark &": { bgcolor: "rgba(255,255,255,.08)", color: "#e29358" } } : {}) }}>{icon}</Box>
          <ArrowOutwardRounded className="tile-arrow" sx={{ fontSize: 20, color: feature ? "inherit" : "text.disabled", opacity: feature ? 0.6 : 1, transition: "transform 200ms, color 200ms" }} />
        </Box>
        <Typography sx={{ mt: 2, fontWeight: 750, fontSize: 17, letterSpacing: "-0.02em" }}>{title}</Typography>
        {text && <Typography sx={{ mt: 0.5, fontSize: 14, color: feature ? "inherit" : "text.secondary", opacity: feature ? 0.75 : 1, lineHeight: 1.5 }}>{text}</Typography>}
      </Card>
    </Box>
  );
}

/** "The model is thinking" with three bouncing dots and an honest note about local speed. */
export function Thinking({ label = "Thinking", note }: { label?: string; note?: string }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", color: "text.secondary" }} role="status" aria-live="polite">
      <Box sx={{ display: "flex", gap: 0.5 }}>
        {[0, 1, 2].map((i) => (
          <Box key={i} component={motion.span} animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "primary.main" }} />
        ))}
      </Box>
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {label}…
        </Typography>
        {note && (
          <Typography variant="caption" color="text.disabled">
            {note}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

/** Empty state with an illustration, a serif line and an optional action. `art={false}` hides the picture. */
export function EmptyState({ title, text, action, art }: { title: string; text?: string; action?: React.ReactNode; art?: React.ReactNode | false }) {
  return (
    <Box sx={{ py: { xs: 4, md: 5.5 }, px: 2, textAlign: "center", border: "1px dashed", borderColor: "divider", borderRadius: "20px" }}>
      {art && (
        <Box aria-hidden sx={{ width: { xs: 150, md: 184 }, aspectRatio: "4 / 3", mx: "auto", mb: 1.5 }}>
          {art}
        </Box>
      )}
      <Typography className="serif" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.1 }}>
        {title}
      </Typography>
      {text && (
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 460, mx: "auto" }}>
          {text}
        </Typography>
      )}
      {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
    </Box>
  );
}

/** Thin rule with a centred serif label. */
export function Divider({ label }: { label?: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 3, color: "text.disabled" }}>
      <Box sx={{ flex: 1, height: "1px", bgcolor: "divider" }} />
      {label && <Typography className="serif" sx={{ fontSize: 16 }}>{label}</Typography>}
      <Box sx={{ flex: 1, height: "1px", bgcolor: "divider" }} />
    </Box>
  );
}

/* ───────────────────────── Existing helpers (kept) ───────────────────────── */

export function ErrorRetry({ error, onRetry }: { error: ApiError | Error | string; onRetry?: () => void }) {
  const msg = typeof error === "string" ? error : error.message;
  return (
    <Alert severity="error" action={onRetry && <Button color="inherit" size="small" onClick={onRetry}>Retry</Button>}>
      {msg}
    </Alert>
  );
}

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <Stack spacing={1.5} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} variant="rounded" height={76} sx={{ borderRadius: "18px" }} />
      ))}
    </Stack>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", color: "text.secondary" }} role="status">
      <CircularProgress size={18} thickness={5} />
      <Typography variant="body2">{label}</Typography>
    </Stack>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <Typography className="serif" color="text.secondary" sx={{ py: 4, textAlign: "center", fontSize: 20 }}>
      {children}
    </Typography>
  );
}
