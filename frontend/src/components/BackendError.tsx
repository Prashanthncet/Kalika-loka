"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import { Eyebrow, Panel, Title } from "./ui";
import { EmptyArt } from "./art/EmptyArt";

/** Shown when the API (or its database) cannot be reached, instead of a blank crash page. */
export default function BackendError({ reset }: { error?: Error; reset: () => void }) {
  return (
    <Stack spacing={3} sx={{ maxWidth: 640, mx: "auto", py: { xs: 4, md: 7 }, px: 2 }}>
      <Box aria-hidden sx={{ width: { xs: 200, md: 260 }, aspectRatio: "4 / 3", ml: -1.5 }}>
        <EmptyArt kind="offline" />
      </Box>
      <Box>
        <Eyebrow>Connection problem</Eyebrow>
        <Title variant="h2" component="h1" accent="learning server." sx={{ mt: 1 }}>
          Can&apos;t reach the
        </Title>
      </Box>
      <Panel tone="sand" pad={2.5}>
        <Typography>
          The app is running, but the backend (port 3501) did not answer. Start it with <code className="mono">npm run dev</code> inside the <code className="mono">backend</code> folder, then try again.
        </Typography>
      </Panel>
      <Button variant="contained" size="large" startIcon={<RefreshRounded />} onClick={reset} sx={{ alignSelf: "flex-start" }}>
        Try again
      </Button>
    </Stack>
  );
}
