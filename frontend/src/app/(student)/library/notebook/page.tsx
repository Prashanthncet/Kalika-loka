"use client";
import Link from "next/link";
import Button from "@mui/material/Button";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import NotesPanel from "@/components/library/NotesPanel";
import { PageHeader } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";

export default function Page() {
  return (
    <>
      <title>Notebook · Library</title>
      <Button component={Link} href="/library" startIcon={<ArrowBackRounded />} sx={{ ml: -1, color: "text.secondary", minHeight: 44 }}>
        Library
      </Button>
      <PageHeader art={<SectionArt name="library" />} eyebrow="Library" title="Your learning" accent="notebook" subtitle="Passages you saved while reading and notes you wrote. Each one links back to its document." />
      <NotesPanel />
    </>
  );
}
