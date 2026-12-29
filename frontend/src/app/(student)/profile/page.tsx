import type { Metadata } from "next";
import ProfileStage from "@/components/profile/ProfileStage";
import { requireUser } from "@/lib/server";

export const metadata: Metadata = { title: "Profile" };

export default async function Page() {
  const u = await requireUser();
  return <ProfileStage user={{ id: u.id, name: u.name, joinedAt: u.joinedAt }} />;
}
