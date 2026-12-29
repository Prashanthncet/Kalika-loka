"use client";
import { useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import { Eyebrow, Panel } from "@/components/ui";

/** Downloads an .ics with the next 7 days of study sessions at the chosen time (works with Google Calendar, Outlook, phones). */
export default function CalendarPanel({ minutes, hasPlan }: { minutes: number; hasPlan: boolean }) {
  const [time, setTime] = useState("19:00");
  const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  const href = () => {
    const q = new URLSearchParams({ time, tz: String(new Date().getTimezoneOffset()), origin: window.location.origin });
    return `/api/v1/path/calendar?${q}`;
  };
  return (
    <Panel tone="sand" pad={3}>
      <Eyebrow>Calendar</Eyebrow>
      <Typography variant="h5" component="h2" sx={{ mt: 0.5 }}>
        Put practice in your <em>week</em>
      </Typography>
      <Typography sx={{ mt: 1, fontSize: 14, color: "text.secondary" }}>
        {hasPlan ? "Seven sessions with this week's tasks" : "Seven daily sessions"}, {minutes} minutes each, with a reminder 10 minutes before.
      </Typography>
      <Stack spacing={1.5} sx={{ mt: 2.5 }}>
        <TextField type="time" label="Study time" value={time} onChange={(e) => setTime(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <Button
          variant="contained"
          startIcon={<EventAvailableOutlined />}
          disabled={!valid}
          onClick={() => {
            const a = document.createElement("a");
            a.href = href();
            a.download = "akshara-loka-study.ics";
            document.body.appendChild(a);
            a.click();
            a.remove();
          }}
          sx={{ minHeight: 52 }}
        >
          Add to calendar
        </Button>
      </Stack>
    </Panel>
  );
}
