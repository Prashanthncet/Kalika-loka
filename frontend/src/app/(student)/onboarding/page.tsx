import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ProfileForm from "@/components/ProfileForm";
import { requireUser } from "@/lib/server";

export const metadata: Metadata = { title: "Set up your learning" };

export default async function Page() {
  const u = await requireUser();
  if (u.onboardingComplete) redirect("/dashboard");
  return (
    <Stack spacing={4} sx={{ maxWidth: 720 }}>
      <Stack spacing={1}>
        <Typography variant="h2" component="h1">
          Welcome! Let&apos;s set up your practice
        </Typography>
        <Typography color="text.secondary">Four quick choices. You can change them any time in Profile.</Typography>
      </Stack>
      <ProfileForm submitLabel="Start learning" initial={u} />
    </Stack>
  );
}
