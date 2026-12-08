"use client";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export type DiffOp = { type: "ok"; word: string } | { type: "missing"; word: string } | { type: "extra"; typed: string } | { type: "wrong"; word: string; typed: string };

const base = { display: "inline-flex", alignItems: "center", gap: 0.5, px: 1.25, minHeight: 34, borderRadius: 100, fontSize: 15, fontWeight: 600 } as const;
const tone = {
  ok: { ...base, bgcolor: "sage.soft", color: "sage.main" },
  miss: { ...base, border: 1.5, borderColor: "primary.main", color: "primary.main" },
  extra: { ...base, border: 1, borderStyle: "dashed", borderColor: "divider", color: "text.secondary" },
};

/** Word-by-word result: sage = heard/correct, terracotta outline = missed. */
export function WordChips({ ops, label }: { ops: DiffOp[]; label: string }) {
  return (
    <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: "wrap" }} role="list" aria-label={label}>
      {ops.map((o, i) => {
        if (o.type === "ok")
          return (
            <Box key={i} role="listitem" sx={tone.ok}>
              {o.word}
            </Box>
          );
        if (o.type === "missing")
          return (
            <Box key={i} role="listitem" sx={tone.miss} aria-label={`missed: ${o.word}`}>
              {o.word}
            </Box>
          );
        if (o.type === "extra")
          return (
            <Box key={i} role="listitem" sx={tone.extra} aria-label={`extra: ${o.typed}`}>
              <s>{o.typed}</s>
            </Box>
          );
        return (
          <Box key={i} role="listitem" sx={tone.miss} aria-label={`you wrote ${o.typed}, expected ${o.word}`}>
            <Box component="s" sx={{ color: "text.secondary", fontWeight: 500 }}>
              {o.typed}
            </Box>
            {o.word}
          </Box>
        );
      })}
    </Stack>
  );
}

export function Legend({ items }: { items: ("ok" | "miss" | "extra")[] }) {
  const text = { ok: "heard / correct", miss: "missed", extra: "extra" };
  return (
    <Stack direction="row" useFlexGap spacing={1.5} sx={{ flexWrap: "wrap" }}>
      {items.map((k) => (
        <Stack key={k} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
          <Box sx={{ ...tone[k], minHeight: 14, width: 22, px: 0 }} />
          <Typography variant="caption" color="text.secondary">
            {text[k]}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}
