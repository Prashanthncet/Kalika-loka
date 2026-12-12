"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import DictationTab from "@/components/pronounce/DictationTab";
import PairsTab from "@/components/pronounce/PairsTab";
import RepeatTab from "@/components/pronounce/RepeatTab";
import ShadowTab from "@/components/pronounce/ShadowTab";
import type { Drills } from "@/components/pronounce/types";
import { ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { useApi } from "@/lib/client";

const TABS = [
  { id: "repeat", label: "Listen & repeat" },
  { id: "shadow", label: "Shadowing" },
  { id: "pairs", label: "Minimal pairs" },
  { id: "dictation", label: "Dictation" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function Page() {
  const me = useApi<{ audioConsent: boolean }>("/me");
  const drills = useApi<Drills>("/pronunciation/drills");
  const [tab, setTab] = useState<TabId>("repeat");
  const [rate, setRate] = useState(0.8);

  return (
    <>
      <title>Pronunciation · Kalika Loka</title>
      <PageHeader art={<SectionArt name="pronounce" />}
        eyebrow="Pronounce · Drills"
        title="Train your ear,"
        accent="then your voice."
        subtitle="Repeat, shadow, tell apart sounds like v and w, and write what you hear. We show what the speech recogniser heard; that is a practice aid, not a pronunciation score."
      />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}>
        {TABS.map((t) => (
          <Tab key={t.id} value={t.id} label={t.label} sx={{ minHeight: 48 }} />
        ))}
      </Tabs>
      <Box sx={{ maxWidth: 820 }}>
        {(me.loading || (tab !== "repeat" && drills.loading)) && <LoadingBlock rows={2} />}
        {me.error && <ErrorRetry error={me.error} onRetry={me.reload} />}
        {tab !== "repeat" && drills.error && <ErrorRetry error={drills.error} onRetry={drills.reload} />}
        {me.data && tab === "repeat" && <RepeatTab audioConsent={me.data.audioConsent} />}
        {me.data && drills.data && tab === "shadow" && <ShadowTab sentences={drills.data.shadowing} audioConsent={me.data.audioConsent} rate={rate} setRate={setRate} />}
        {me.data && drills.data && tab === "pairs" && <PairsTab groups={drills.data.groups} pairs={drills.data.pairs} audioConsent={me.data.audioConsent} />}
        {drills.data && tab === "dictation" && <DictationTab sentences={drills.data.dictation} rate={rate} setRate={setRate} />}
        <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 3 }}>
          Voices are your browser&apos;s own. Speech recognition may need an internet connection in some browsers; you can always type instead.
        </Typography>
      </Box>
    </>
  );
}
