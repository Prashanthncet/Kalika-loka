import { z } from "zod";
import { GOALS, LEVELS, SUPPORT_LANGUAGES } from "./models/user";

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(64),
  password: z.string().min(1).max(128),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80).optional(),
  supportLanguage: z.enum(SUPPORT_LANGUAGES),
  level: z.enum(LEVELS),
  goal: z.enum(GOALS),
  dailyTargetMinutes: z.number().int().min(5).max(120),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export const lessonInput = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "lowercase letters, numbers and dashes").max(60),
  title: z.string().trim().min(1).max(120),
  level: z.enum(LEVELS),
  topic: z.string().trim().min(1).max(60),
  order: z.number().int().min(0).default(0),
  explanation: z.string().trim().min(1).max(5000),
  examples: z.array(z.object({ en: z.string().trim().min(1), note: z.string().trim().default("") })).max(10).default([]),
  kannadaHint: z.string().trim().max(1000).default(""),
  estimatedMinutes: z.number().int().min(1).max(60).default(5),
  published: z.boolean().default(true),
});

export const questionInput = z
  .object({
    type: z.enum(["mcq", "fill"]),
    prompt: z.string().trim().min(1).max(500),
    options: z.array(z.string().trim().min(1)).max(6).default([]),
    answer: z.string().trim().min(1).max(200),
    explanation: z.string().trim().min(1).max(1000),
    difficulty: z.number().int().min(1).max(3).default(1),
  })
  .refine((q) => q.type === "fill" || (q.options.length >= 2 && q.options.includes(q.answer)), {
    message: "MCQ needs 2+ options and the answer must be one of them",
    path: ["answer"],
  });

export const scenarioInput = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  title: z.string().trim().min(1).max(100),
  level: z.enum(LEVELS).default("beginner"),
  description: z.string().trim().max(300).default(""),
  persona: z.string().trim().min(1).max(500),
  opening: z.string().trim().min(1).max(300),
  published: z.boolean().default(true),
});
