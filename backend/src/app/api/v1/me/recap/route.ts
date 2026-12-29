import { route } from "@/lib/api";
import { Activity } from "@/lib/models/content";
import { buildRecap } from "@/lib/recap";
import { FEATURE_LABEL } from "@/lib/tracker";

export const GET = route({}, async ({ user }) => {
  const rows = await Activity.aggregate<{ _id: { day: string; type: string }; n: number; first: Date }>([
    { $match: { userId: user._id } },
    { $group: { _id: { day: "$day", type: "$type" }, n: { $sum: 1 }, first: { $min: "$createdAt" } } },
  ]);
  return buildRecap(
    rows.map((r) => ({ day: r._id.day, type: r._id.type, n: r.n, first: r.first })),
    user.createdAt,
    (type) => FEATURE_LABEL[type] ?? { label: type, href: "/dashboard" },
  );
});
