import { route } from "@/lib/api";

export const GET = route({}, async ({ user: u }) => ({
  id: String(u._id),
  name: u.name,
  guest: !!u.guest,
  supportLanguage: u.supportLanguage,
  level: u.level,
  goal: u.goal,
  dailyTargetMinutes: u.dailyTargetMinutes,
  onboardingComplete: u.onboardingComplete,
  audioConsent: u.audioConsent,
  joinedAt: u.createdAt,
}));
