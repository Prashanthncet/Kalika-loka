"use client";
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export const countWords = (s: string) => (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) ?? []).length;
/** ~200 words a minute for a careful reader. */
export const readingTime = (words: number) => (words === 0 ? "0 min read" : words < 200 ? "< 1 min read" : `${Math.round(words / 200)} min read`);

/** A clean writing surface: paper sheet, generous line height, word count and reading time in the footer. */
export function WritingSurface({ value, onChange, placeholder, target, maxLength = 3000, minRows = 10, label = "Your writing", disabled, footer }: { value: string; onChange: (v: string) => void; placeholder?: string; target?: number; maxLength?: number; minRows?: number; label?: string; disabled?: boolean; footer?: React.ReactNode }) {
  const words = countWords(value);
  return (
    <Box sx={{ borderRadius: "22px", border: "1px solid", borderColor: "divider", bgcolor: "paperRaised", boxShadow: "0 30px 60px -48px rgba(60,35,15,.5)", overflow: "hidden", "&:focus-within": { borderColor: "text.secondary" } }}>
      <InputBase
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        multiline
        minRows={minRows}
        fullWidth
        disabled={disabled}
        inputProps={{ maxLength, "aria-label": label, spellCheck: true }}
        sx={{ px: { xs: 2.25, md: 4 }, pt: { xs: 2.25, md: 3.5 }, pb: 2, fontSize: { xs: 16.5, md: 18 }, lineHeight: 1.75, alignItems: "flex-start", "& textarea::placeholder": { fontStyle: "italic", opacity: 0.55 } }}
      />
      <Stack direction="row" sx={{ alignItems: "center", gap: 2, px: { xs: 2.25, md: 4 }, py: 1.5, borderTop: "1px solid", borderColor: "divider", bgcolor: "surfaceContainerLow", flexWrap: "wrap" }}>
        <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }} aria-live="polite">
          {words} {words === 1 ? "word" : "words"}
          {target ? <Box component="span" sx={{ color: "text.secondary", fontWeight: 500 }}> / ~{target}</Box> : null}
        </Typography>
        <Typography variant="body2" color="text.secondary" className="serif" sx={{ fontSize: 16 }}>
          {readingTime(words)}
        </Typography>
        {target ? <LinearProgress variant="determinate" value={Math.min(100, (words / target) * 100)} sx={{ flex: 1, minWidth: 60, maxWidth: 180 }} aria-label="Length towards the target" /> : <Box sx={{ flex: 1 }} />}
        {footer}
        {value.length > maxLength * 0.9 && (
          <Typography variant="caption" color="warning.main">
            {value.length}/{maxLength}
          </Typography>
        )}
      </Stack>
    </Box>
  );
}

export type Note = { original?: string; suggestion?: string; why: string };

/** Editorial note: original (struck through) → suggestion, then why. */
export function EditorialNote({ note, label, index }: { note: Note; label?: string; index?: number }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: index !== undefined ? "28px 1fr" : "1fr", gap: 1.5, py: 1.75, borderTop: "1px solid", borderColor: "divider", "&:first-of-type": { borderTop: 0 } }}>
      {index !== undefined && (
        <Typography className="serif" sx={{ fontSize: 22, color: "primary.main", lineHeight: 1.1 }}>
          {index + 1}
        </Typography>
      )}
      <Box sx={{ minWidth: 0 }}>
        {label && (
          <Typography variant="overline" color="text.secondary" sx={{ display: "block", lineHeight: 1.6 }}>
            {label}
          </Typography>
        )}
        {(note.original || note.suggestion) && (
          <Typography sx={{ fontSize: 17, lineHeight: 1.55, overflowWrap: "anywhere" }}>
            {note.original && (
              <Box component="span" sx={{ textDecoration: "line-through", textDecorationColor: "var(--mui-palette-primary-main)", color: "text.secondary" }}>
                {note.original}
              </Box>
            )}
            {note.original && note.suggestion && (
              <Box component="span" sx={{ mx: 1, color: "text.disabled" }}>
                →
              </Box>
            )}
            {note.suggestion && (
              <Box component="span" sx={{ color: "sage.main", fontWeight: 700 }}>
                {note.suggestion}
              </Box>
            )}
          </Typography>
        )}
        <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: 15 }}>
          {note.why}
        </Typography>
      </Box>
    </Box>
  );
}

/** Pill tabs (role=tablist) for switching modes. */
export function PillTabs<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; hint?: string }[]; label: string }) {
  return (
    <Box role="tablist" aria-label={label} sx={{ display: "inline-flex", p: 0.5, gap: 0.5, borderRadius: 100, bgcolor: "surfaceContainer", border: "1px solid", borderColor: "divider", maxWidth: "100%" }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Box
            key={o.value}
            component="button"
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            sx={{ border: 0, cursor: "pointer", font: "inherit", fontWeight: 700, fontSize: 15, px: { xs: 2, sm: 2.75 }, minHeight: 44, borderRadius: 100, whiteSpace: "nowrap", bgcolor: on ? "ink" : "transparent", color: on ? "background.default" : "text.secondary", transition: "background-color 200ms, color 200ms", "&:hover": { color: on ? "background.default" : "text.primary" }, "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 } }}
          >
            {o.label}
          </Box>
        );
      })}
    </Box>
  );
}
