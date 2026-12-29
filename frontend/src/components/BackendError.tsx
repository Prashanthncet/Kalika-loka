"use client";
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import { Panel, Title } from "./ui";

const KEY = "al_auto_reload";
const MAX_RELOADS = 3;

/** Automatic reloads in the last five minutes: a page with a real bug must not reload for ever. */
function recentReloads(): number[] {
  try {
    return (JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as number[]).filter((t) => Date.now() - t < 5 * 60_000);
  } catch {
    return [];
  }
}

/**
 * Shown when the API (or its database) cannot be reached. It keeps checking and reloads once the server answers.
 * If the server answers but the page still fails after a few reloads, it says so and stops.
 */
export default function BackendError({ reset }: { error?: Error; reset: () => void }) {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      const ok = await fetch("/api/v1/health", { cache: "no-store", signal: AbortSignal.timeout(20000) })
        .then((r) => r.ok)
        .catch(() => false);
      if (stopped) return;
      if (!ok) {
        timer = setTimeout(check, 5000); // one request at a time
        return;
      }
      const before = recentReloads();
      if (before.length >= MAX_RELOADS) return setStuck(true);
      try {
        sessionStorage.setItem(KEY, JSON.stringify([...before, Date.now()]));
      } catch {
        return setStuck(true); // without a counter, reloading could go on for ever
      }
      window.location.reload(); // a full reload also lets a first-time visitor get a session
    }
    timer = setTimeout(check, 3000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <Stack spacing={3} sx={{ maxWidth: 640, mx: "auto", py: { xs: 4, md: 7 }, px: 2 }}>
      <Box>
        <Title variant="h2" component="h1" accent={stuck ? "went wrong." : "learning server."}>
          {stuck ? "Something" : "Waking up the"}
        </Title>
      </Box>
      <Panel tone="sand" pad={2.5}>
        <Stack direction="row" spacing={2} role="status" sx={{ alignItems: "center" }}>
          {!stuck && <CircularProgress size={28} aria-hidden sx={{ flexShrink: 0 }} />}
          <Typography>
            {stuck ? "This page could not open. Wait a little, then try again." : "This can take about a minute. The page will open by itself, so you can simply wait."}
          </Typography>
        </Stack>
      </Panel>
      <Button
        variant="contained"
        size="large"
        startIcon={<RefreshRounded />}
        onClick={() => {
          reset();
          window.location.reload();
        }}
        sx={{ alignSelf: "flex-start", minHeight: 48 }}
      >
        Try again now
      </Button>
    </Stack>
  );
}
