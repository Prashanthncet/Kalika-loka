"use client";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/** Shown when the API (or its database) cannot be reached, instead of a blank crash page. */
export default function BackendError({ reset }: { error?: Error; reset: () => void }) {
  return (
    <Stack spacing={2} sx={{ maxWidth: 640, mx: "auto", py: 6, px: 2 }}>
      <Typography variant="h3" component="h1">
        Can&apos;t reach the learning server
      </Typography>
      <Alert severity="warning">
        The app is running, but the backend (port 3501) did not answer. Start it with <code>npm run dev</code> inside the <code>backend</code> folder, then try again.
      </Alert>
      <Button variant="contained" onClick={reset} sx={{ alignSelf: "flex-start" }}>
        Try again
      </Button>
    </Stack>
  );
}
