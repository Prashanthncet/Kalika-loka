"use client";
import { useState } from "react";
import Box from "@mui/material/Box";
import CoachMode from "@/components/write/CoachMode";
import FeedbackMode from "@/components/write/FeedbackMode";
import { PillTabs } from "@/components/write/Surface";
import { PageHeader } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";

type Mode = "coach" | "feedback";

export default function Page() {
  const [mode, setMode] = useState<Mode>("coach");
  return (
    <>
      <title>Writing · Kalika Loka</title>
      <PageHeader art={<SectionArt name="write" />}
        eyebrow="Writing studio"
        title="Write it yourself,"
        accent="with a coach beside you"
        subtitle={mode === "coach" ? "Pick a task. The coach asks questions and gives one next step at a time. It never writes it for you." : "Paste a finished piece and get editorial notes on grammar, clarity, vocabulary, tone and organisation."}
        action={
          <PillTabs<Mode>
            label="Writing mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "coach", label: "Coach" },
              { value: "feedback", label: "Quick feedback" },
            ]}
          />
        }
      />
      <Box role="tabpanel" aria-label={mode === "coach" ? "Coach" : "Quick feedback"}>
        {mode === "coach" ? <CoachMode /> : <FeedbackMode />}
      </Box>
    </>
  );
}
