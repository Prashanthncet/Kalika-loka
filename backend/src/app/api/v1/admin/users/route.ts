import { route } from "@/lib/api";
import { User } from "@/lib/models/user";

export const GET = route({ aud: "admin" }, async ({ url }) => {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const size = 25;
  const [rows, total] = await Promise.all([User.find().sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(), User.countDocuments()]);
  return {
    page,
    pages: Math.max(1, Math.ceil(total / size)),
    total,
    items: rows.map((u) => ({ id: String(u._id), name: u.name, email: u.email ?? "", role: u.role, level: u.level, goal: u.goal, createdAt: u.createdAt })),
  };
});
