import { z } from "zod";
import { InterviewFeedbackSchema } from "@/lib/contracts";
import { limitOrThrow, route } from "@/lib/api";
import { chatJson } from "@/lib/providers/llm";
import { logActivity, recordMistakes, requireFlag } from "@/lib/services";

const INTERVIEW_SYSTEM = `You are a supportive English mock-interview coach for Indian college students and job seekers.
Given an interview question and the learner's answer, reply with ONLY a JSON object of exactly this shape:
{"summary":"...","checklist":[{"criterion":"...","met":true,"tip":"..."}],"corrected_answer":"...","stronger_answer":"...","issues":[{"category":"articles","span":"wrong words","replacement":"right words","explanation_simple":"why, in simple English","example":"..."}],"encouragement":"..."}
The fields:
- summary: 1-2 sentences of warm, specific feedback (no numeric scores).
- checklist: 3-5 concrete criteria (e.g., "Answered directly", "Gave a specific example", "Clear structure") with met (boolean) and a short tip.
- corrected_answer: the learner's own answer with grammar/clarity fixed.
- stronger_answer: a natural, confident version they could say in an interview.
- issues: up to 4 specific grammar/wording mistakes found.
- encouragement: 1 brief encouraging sentence.`;

/** Feedback on one mock-interview answer: yes/no checklist, a grammar-fixed version and a stronger version. No numeric score. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("tutor");
  limitOrThrow(`int:${user._id}`, 12, 60_000);
  const { question, answer } = z.object({ question: z.string().trim().min(3).max(300), answer: z.string().trim().min(3).max(1500) }).parse(await req.json());
  const result = await chatJson(
    InterviewFeedbackSchema,
    [
      { role: "system", content: `${INTERVIEW_SYSTEM}\nLearner level: ${user.level}. Goal: ${user.goal}.` },
      { role: "user", content: `Interview question: ${question}\nLearner's answer: ${answer}` },
    ],
    "interview:feedback",
  );
  await Promise.all([logActivity(user._id, "interview", question.slice(0, 80)), recordMistakes(user._id, result.issues, "interview")]);
  return result;
});
