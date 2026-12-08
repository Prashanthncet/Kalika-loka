import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Box from "@mui/material/Box";
import { PageHeader, Panel } from "@/components/ui";
import ProfileForm from "@/components/ProfileForm";
import { requireUser } from "@/lib/server";

export const metadata: Metadata = { title: "Set up your learning" };

export default async function Page() {
  const u = await requireUser();
  if (u.onboardingComplete) redirect("/dashboard");
  return (
    <Box sx={{ maxWidth: 780 }}>
      <PageHeader eyebrow="ಸ್ವಾಗತ · Welcome" title="Let's set up" accent="your practice." subtitle="A few quick choices. You can change them any time in Profile." />
      <Panel pad={4}>
        <ProfileForm submitLabel="Start learning" initial={u} />
      </Panel>
    </Box>
  );
}
