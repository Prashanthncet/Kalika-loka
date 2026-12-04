import type { Metadata } from "next";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AccountData from "@/components/AccountData";
import ProfileForm from "@/components/ProfileForm";
import { requireUser } from "@/lib/server";

export const metadata: Metadata = { title: "Profile" };

export default async function Page() {
  const u = await requireUser();
  return (
    <Stack spacing={4} sx={{ maxWidth: 720 }}>
      <Stack spacing={0.5}>
        <Typography variant="h2" component="h1">
          Profile
        </Typography>
        <Typography color="text.secondary">No account needed: your progress is saved in this browser. Clearing site data or switching device starts fresh, so download your data below to keep a copy.</Typography>
      </Stack>
      <ProfileForm submitLabel="Save changes" initial={u} />
      <Divider />
      <AccountData audioConsent={u.audioConsent} />
    </Stack>
  );
}
