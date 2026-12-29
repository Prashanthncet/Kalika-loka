import { HttpError, route } from "@/lib/api";
import { User } from "@/lib/models/user";
import { oid } from "@/lib/services";
import { buildTracker } from "@/lib/tracker";

/** Admin: the same learning record as the student's own Progress page, for one student. */
export const GET = route({ aud: "admin" }, async ({ params }) => {
  const id = oid(params.id);
  const u = await User.findById(id).lean();
  if (!u) throw new HttpError(404, "not_found", "Student not found.");
  return {
    student: { id: String(u._id), name: u.name, level: u.level, goal: u.goal, language: u.supportLanguage, joinedAt: u.createdAt },
    ...(await buildTracker(id)),
  };
});
