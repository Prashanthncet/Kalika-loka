import { route } from "@/lib/api";
import { INTERVIEW_QUESTIONS } from "@/lib/daily-data";

export const GET = route({}, async () => ({ questions: INTERVIEW_QUESTIONS }));
