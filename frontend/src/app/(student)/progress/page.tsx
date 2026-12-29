"use client";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Features, Missions, Recent, SummaryCards, Skills, Timeline } from "@/components/progress/Sections";
import type { Tracker } from "@/components/progress/types";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { useApi } from "@/lib/client";

export default function Page() {
  const { data, error, loading, reload } = useApi<Tracker>("/progress/tracker");
  return (
    <>
      <title>Progress · Akshara Loka</title>
      <PageHeader eyebrow="Progress" title="Evidence," accent="not guesses." subtitle="Everything you practise, tracked in one place." />
      {loading && <LoadingBlock rows={4} />}
      {error && <ErrorRetry error={error} onRetry={reload} />}
      {data && (
        <Stack spacing={{ xs: 3, md: 4 }}>
          <SummaryCards s={data.summary} />
          <Missions m={data.missions} />
          <Features t={data} />
          <Skills l={data.learning} />
          <Timeline days={data.timeline} />
          <Recent items={data.recent} />
          <Typography variant="caption" color="text.secondary">
            Counts show practice evidence, not an official English score. Minutes are estimates.
          </Typography>
        </Stack>
      )}
    </>
  );
}
