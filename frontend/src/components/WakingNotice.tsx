"use client";
import { useEffect, useState } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import { WAKING_EVENT } from "@/lib/client";

/** A small note while a page is waiting for the server, so a long skeleton does not look broken. */
export default function WakingNotice() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const listen = (e: Event) => setOn((e as CustomEvent<boolean>).detail);
    window.addEventListener(WAKING_EVENT, listen);
    return () => window.removeEventListener(WAKING_EVENT, listen);
  }, []);
  return (
    <Snackbar
      open={on}
      anchorOrigin={{ vertical: "top", horizontal: "center" }}
      message="Waking up the server, one moment…"
      action={<CircularProgress size={18} aria-hidden sx={{ color: "inherit", mr: 1 }} />}
      // below the page header, so the title and back button stay usable
      sx={{ "&.MuiSnackbar-anchorOriginTopCenter": { top: 72 }, "& .MuiSnackbarContent-root": { flexWrap: "nowrap" }, "& .MuiSnackbarContent-message": { minWidth: 0 } }}
    />
  );
}
