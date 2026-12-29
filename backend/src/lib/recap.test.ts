import { describe, expect, it } from "vitest";
import { buildRecap, type RecapRow } from "./recap";

const label = (t: string) => ({ label: t.toUpperCase(), href: `/${t}` });
const row = (day: string, type: string, n: number): RecapRow => ({ day, type, n, first: new Date(`${day}T06:00:00Z`) });
const joined = new Date("2026-11-20T04:00:00Z");
const now = new Date("2026-12-29T10:00:00Z");

describe("buildRecap", () => {
  it("is empty but valid for someone who has not practised", () => {
    const r = buildRecap([], joined, label, now);
    expect(r.totalMinutes).toBe(0);
    expect(r.weekday).toBeNull();
    expect(r.features).toEqual([]);
    expect(r.month).toEqual({ name: "December", percentGone: 94, daysGone: 29, daysPractised: 0, minutes: 0 });
    expect(r.joinedAt).toBe(joined.toISOString());
  });

  it("counts this month separately from all time", () => {
    const r = buildRecap([row("2026-11-30", "talk", 2), row("2026-12-01", "talk", 1), row("2026-12-01", "game", 1), row("2026-12-05", "talk", 1)], joined, label, now);
    expect(r.month.daysPractised).toBe(2);
    expect(r.month.minutes).toBeLessThan(r.totalMinutes);
  });

  it("ignores the mission reward and ranks features by minutes", () => {
    const r = buildRecap([row("2026-12-01", "mission", 1), row("2026-12-01", "interview", 4), row("2026-12-02", "daily_phrase", 1)], joined, label, now);
    expect(r.features.map((f) => f.type)).toEqual(["interview", "daily_phrase"]);
    expect(r.features[0]).toMatchObject({ label: "INTERVIEW", href: "/interview", count: 4, firstAt: "2026-12-01T06:00:00.000Z" });
  });

  it("keeps the earliest first use of a feature", () => {
    const r = buildRecap([row("2026-12-09", "talk", 1), row("2026-12-02", "talk", 1)], joined, label, now);
    expect(r.features[0].firstAt).toBe("2026-12-02T06:00:00.000Z");
  });

  it("names the favourite weekday and only compares when there is a second one", () => {
    // 2026-12-06 is a Sunday, 2026-12-07 a Monday.
    const one = buildRecap([row("2026-12-06", "talk", 3)], joined, label, now);
    expect(one.weekday).toMatchObject({ name: "Sunday", morePercent: null });
    const two = buildRecap([row("2026-12-06", "talk", 3), row("2026-12-07", "talk", 2)], joined, label, now);
    expect(two.weekday).toMatchObject({ name: "Sunday", morePercent: 50 });
  });
});
