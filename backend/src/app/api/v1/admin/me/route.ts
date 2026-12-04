import { route } from "@/lib/api";

export const GET = route({ aud: "admin" }, async ({ user }) => ({ id: String(user._id), name: user.name, email: user.email }));
