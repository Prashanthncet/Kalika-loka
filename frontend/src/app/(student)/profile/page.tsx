import TutorMemory from "@/components/TutorMemory";
import type { Metadata } from "next";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import AccountData from "@/components/AccountData";
import ProfileForm from "@/components/ProfileForm";
import { PageHeader, Panel } from "@/components/ui";
import { SectionArt } from "@/components/art/SectionArt";
import { requireUser } from "@/lib/server";

export const metadata: Metadata = { title: "Profile" };

export default async function Page() {
  const u = await requireUser();
  return (
    <>
      <PageHeader art={<SectionArt name="profile" />}
        eyebrow="Profile"
        title="You and"
        accent="your settings."
        subtitle="No account needed: your progress is saved in this browser. Clearing site data or switching device starts fresh, so download your data below to keep a copy."
      />
      <Grid container spacing={{ xs: 3, lg: 4 }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Panel pad={4}>
            <ProfileForm submitLabel="Save changes" initial={u} />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={3}>
            <TutorMemory />
            <Panel pad={3.5}>
              <AccountData audioConsent={u.audioConsent} />
            </Panel>
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}
