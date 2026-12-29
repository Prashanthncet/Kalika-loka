"use client";
import { useState } from "react";
import ScenarioGallery from "@/components/speak/ScenarioGallery";
import SpeakSession from "@/components/speak/SpeakSession";
import type { Scenario } from "@/components/speak/types";
import { EmptyState, ErrorRetry, LoadingBlock, PageHeader } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { useApi } from "@/lib/client";

export default function Page() {
  const scenarios = useApi<{ scenarios: Scenario[] }>("/speaking/scenarios");
  const me = useApi<{ audioConsent: boolean; supportLanguage?: string }>("/me");
  const [active, setActive] = useState<string | null>(null);

  if (active && me.data)
    return (
      <>
        <title>Role-play · Akshara Loka</title>
        <SpeakSession key={active} scenarioId={active} audioConsent={me.data.audioConsent} supportLanguage={me.data.supportLanguage} onExit={() => setActive(null)} />
      </>
    );
  return (
    <>
      <title>Role-play · Akshara Loka</title>
      <PageHeader art={<SectionArt name="speak" />} eyebrow="Speak · Role-play" title="Real situations," accent="real English." subtitle="Pick a real-life scene and speak in English. Stuck? Tap ಕನ್ನಡ / తెలుగు to understand. Every mistake is fixed with you, in your language, before you move on." />
      {(scenarios.loading || me.loading) && <LoadingBlock rows={4} />}
      {scenarios.error && <ErrorRetry error={scenarios.error} onRetry={scenarios.reload} />}
      {scenarios.data && scenarios.data.scenarios.length === 0 && <EmptyState title="No scenes yet" text="Your teacher has not published any role-plays." />}
      {scenarios.data && scenarios.data.scenarios.length > 0 && (
        <ScenarioGallery scenarios={scenarios.data.scenarios} onOpen={(s) => setActive(s.id)} disabled={!me.data} />
      )}
    </>
  );
}
