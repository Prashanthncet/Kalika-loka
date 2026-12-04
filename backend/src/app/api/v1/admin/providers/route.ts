import { route } from "@/lib/api";
import { ProviderUsage } from "@/lib/models/content";
import { providerStatus } from "@/lib/providers/health";

export const GET = route({ aud: "admin" }, async () => {
  const since = new Date(Date.now() - 24 * 3600_000);
  const [status, usage] = await Promise.all([
    providerStatus(),
    ProviderUsage.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: "$provider", calls: { $sum: 1 }, errors: { $sum: { $cond: [{ $eq: ["$status", "error"] }, 1, 0] } }, avgLatencyMs: { $avg: "$latencyMs" } } },
    ]),
  ]);
  return { status, usage24h: usage.map((u) => ({ provider: u._id, calls: u.calls, errors: u.errors, avgLatencyMs: Math.round(u.avgLatencyMs ?? 0) })) };
});
