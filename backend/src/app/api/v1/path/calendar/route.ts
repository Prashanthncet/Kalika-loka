import { z } from "zod";
import { route } from "@/lib/api";
import { StudyPlan } from "@/lib/models/path";
import { buildIcs, nextSessions } from "@/lib/path/ics";
import { currentWeek } from "@/lib/path/plan";

const query = z.object({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("19:00"),
  tz: z.coerce.number().int().min(-840).max(720).default(-330),
});

/** .ics with the next 7 days of study sessions at the chosen local time, titled from this week's plan tasks. */
export const GET = route({}, async ({ user, url }) => {
  const { time, tz } = query.parse(Object.fromEntries(url.searchParams));
  const plan = await StudyPlan.findOne({ userId: user._id }).lean();
  const minutes = plan?.dailyMinutes ?? user.dailyTargetMinutes ?? 15;
  const origin = url.searchParams.get("origin") && /^https?:\/\/[\w.:-]+$/.test(url.searchParams.get("origin")!) ? url.searchParams.get("origin")! : "";
  const starts = nextSessions(time, tz, 7);
  const events = starts.map((start, i) => {
    let summary = "English practice · Akshara Loka";
    let description = `${minutes} minutes of English practice.`;
    let link: string | undefined;
    if (plan) {
      const n = Math.min(plan.weeks, currentWeek(plan.startDate, plan.weeks, start));
      const week = plan.plan.find((w) => w.n === n) ?? plan.plan[0];
      const task = week?.tasks[i % week.tasks.length];
      if (task) {
        summary = `English: ${task.title}`;
        description = `${task.detail} (Week ${n}: ${week.focus})`;
        link = origin ? `${origin}${task.href}` : undefined;
      }
    }
    const day = start.toISOString().slice(0, 10).replace(/-/g, "");
    return { uid: `${user._id}-${day}@akshara-loka`, start, minutes, summary, description, url: link };
  });
  return new Response(buildIcs(events), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="akshara-loka-study.ics"',
      "Cache-Control": "no-store",
    },
  });
});
