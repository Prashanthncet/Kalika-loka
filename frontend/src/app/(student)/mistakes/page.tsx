"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ReplayRounded from "@mui/icons-material/ReplayRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { AnimatePresence } from "motion/react";
import MistakeCard, { type MistakeItem } from "@/components/talk/MistakeCard";
import ReviewDrill from "@/components/talk/ReviewDrill";
import Sparkline from "@/components/talk/Sparkline";
import type { Focus } from "@/components/talk/types";
import { EmptyArt } from "@/components/art/EmptyArt";
import { EmptyState, ErrorRetry, Eyebrow, LoadingBlock, PageHeader, Panel, Stat } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { api, useApi } from "@/lib/client";

type Cat = { category: string; label: string; count: number; open: number; mastered: number; due: number; spark: number[] };
type Book = { total: number; open: number; due: number; spark: number[]; categories: Cat[]; week: { added: number; reviewed: number; passed: number; mastered: number }; focus: Focus; items: MistakeItem[] };

export default function MistakesPage() {
  const book = useApi<Book>("/mistakes");
  const me = useApi<{ audioConsent: boolean }>("/me");
  const [cat, setCat] = useState<string | null>(null);
  const [status, setStatus] = useState<"open" | "mastered" | "all">("open");
  const [drill, setDrill] = useState<{ open: boolean; category?: string }>({ open: false });

  const items = useMemo(() => (book.data?.items ?? []).filter((m) => (!cat || m.category === cat) && (status === "all" || (status === "mastered" ? m.mastered : !m.mastered))), [book.data, cat, status]);

  async function remove(id: string) {
    book.setData((d) => (d ? { ...d, items: d.items.filter((m) => m.id !== id) } : d));
    try {
      await api(`/mistakes/${id}`, { method: "DELETE" });
    } finally {
      void book.reload();
    }
  }

  if (book.loading && !book.data) return <LoadingBlock rows={4} />;
  if (book.error) return <ErrorRetry error={book.error} onRetry={book.reload} />;
  const d = book.data!;
  const catDue = cat ? (d.categories.find((c) => c.category === cat)?.due ?? 0) : d.due;

  return (
    <>
      <PageHeader art={<SectionArt name="mistakes" />}
        eyebrow="Mistake book"
        title="Every slip,"
        accent="a lesson"
        subtitle="Corrections from Talk, the tutor, speaking and writing land here. Fix each one again after 1, 3, 7, 14 and 30 days and it is yours for good."
        action={
          <Button variant="contained" size="large" startIcon={<ReplayRounded />} disabled={!catDue} onClick={() => setDrill({ open: true, category: cat ?? undefined })} sx={{ minHeight: 52 }}>
            {catDue ? `Review now (${catDue} due)` : "Nothing due"}
          </Button>
        }
      />

      {d.total === 0 ? (
        <EmptyState
          art={<EmptyArt kind="success" />}
          title="No mistakes yet — nice."
          text="Have a conversation in Talk. Each correction (and the small slips) will be saved here for spaced review."
          action={
            <Button component={Link} href="/talk" variant="contained">
              Start talking
            </Button>
          }
        />
      ) : (
        <Stack spacing={3}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.4fr 1fr" }, gap: 2 }}>
            <Panel pad={3}>
              <Eyebrow color="text.secondary">This week</Eyebrow>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" }, gap: 2.5, mt: 1.5 }}>
                <Stat value={d.open} label="open" hint={`${d.total} in total`} />
                <Stat value={d.week.added} label="new" hint="last 7 days" />
                <Stat value={d.week.reviewed ? `${d.week.passed}/${d.week.reviewed}` : "0"} label="reviews passed" />
                <Stat value={d.week.mastered} label="mastered" />
              </Box>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center", mt: 3, pt: 2, borderTop: 1, borderColor: "divider" }}>
                <Sparkline data={d.spark} width={180} height={36} label="New mistakes per day" />
                <Typography variant="body2" color="text.secondary">
                  New mistakes per day, last 30 days
                </Typography>
              </Stack>
            </Panel>
            {d.focus && (
              <Panel tone="espresso" pad={3}>
                <Eyebrow color="#e29358">Today&apos;s focus</Eyebrow>
                <Typography sx={{ fontSize: { xs: 26, md: 30 }, fontWeight: 800, letterSpacing: "-0.03em", mt: 1, lineHeight: 1.1 }}>
                  {d.focus.label}
                </Typography>
                <Typography className="serif" sx={{ fontSize: 18, opacity: 0.85, mt: 0.5 }}>
                  {d.focus.open} open · your weakest area
                </Typography>
                {d.focus.tip && <Typography sx={{ mt: 1.5, fontSize: 14.5, opacity: 0.9 }}>{d.focus.tip}</Typography>}
                <Button component={Link} href="/talk?topic=focus" variant="contained" endIcon={<ArrowForwardRounded />} sx={{ mt: 2.5 }}>
                  Talk about “{d.focus.topic}”
                </Button>
              </Panel>
            )}
          </Box>

          <Box>
            <Eyebrow color="text.secondary" sx={{ mb: 1.25 }}>
              By type
            </Eyebrow>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, 1fr)", lg: "repeat(4, 1fr)" }, gap: 1.25 }}>
              {d.categories.map((c) => {
                const on = cat === c.category;
                return (
                  <ButtonBase
                    key={c.category}
                    onClick={() => setCat(on ? null : c.category)}
                    aria-pressed={on}
                    sx={{ display: "block", textAlign: "left", p: 1.75, borderRadius: "18px", border: 1, borderColor: on ? "primary.main" : "divider", bgcolor: on ? "primaryContainer.main" : "background.paper", transition: "all 160ms", "&:hover": { borderColor: "primary.main" }, minWidth: 0 }}
                  >
                    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline" }}>
                      <Typography sx={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.label}</Typography>
                      <Typography sx={{ fontWeight: 800, fontSize: 20, letterSpacing: "-0.03em" }}>{c.open}</Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                      {c.due ? `${c.due} due` : "none due"}
                      {c.mastered ? ` · ${c.mastered} mastered` : ""}
                    </Typography>
                    <Sparkline data={c.spark} width={110} height={22} label={`${c.label} mistakes per day`} />
                  </ButtonBase>
                );
              })}
            </Box>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
            <Typography variant="h4" component="h2" sx={{ fontSize: { xs: 22, md: 26 } }}>
              {cat ? d.categories.find((c) => c.category === cat)?.label : "All mistakes"}{" "}
              <Box component="span" sx={{ color: "text.disabled", fontWeight: 500 }}>
                {items.length}
              </Box>
            </Typography>
            <ToggleButtonGroup size="small" exclusive value={status} onChange={(_, v) => v && setStatus(v)} aria-label="Show" sx={{ "& .MuiToggleButton-root": { px: 2, minHeight: 40, textTransform: "none", fontWeight: 650 } }}>
              <ToggleButton value="open">Open</ToggleButton>
              <ToggleButton value="mastered">Mastered</ToggleButton>
              <ToggleButton value="all">All</ToggleButton>
            </ToggleButtonGroup>
          </Stack>

          {items.length === 0 ? (
            <EmptyState title={status === "mastered" ? "Nothing mastered here yet." : "Nothing open here."} text={status === "mastered" ? "Pass the 30-day review and a mistake moves here." : undefined} />
          ) : (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1.5 }}>
              <AnimatePresence>
                {items.map((m, i) => (
                  <MistakeCard key={m.id} m={m} index={i} onDelete={remove} />
                ))}
              </AnimatePresence>
            </Box>
          )}
        </Stack>
      )}

      <ReviewDrill
        open={drill.open}
        category={drill.category}
        audioConsent={!!me.data?.audioConsent}
        onClose={(changed) => {
          setDrill({ open: false });
          if (changed) void book.reload();
        }}
      />
    </>
  );
}
