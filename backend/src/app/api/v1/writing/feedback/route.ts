import { z } from "zod";
import { WRITING_SYSTEM } from "@/lib/ai/prompts";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { WritingSchema } from "@/lib/contracts";
import { Writing } from "@/lib/models/content";
import { checkGrammar } from "@/lib/providers/grammar";
import { chatJson, LlmOutputError } from "@/lib/providers/llm";
import { logActivity, requireFlag } from "@/lib/services";

const KINDS = ["paragraph", "email", "self_introduction", "resume_summary", "answer"] as const;

export const POST = route({}, async ({ req, user }) => {
  await requireFlag("writing");
  limitOrThrow(`wr:${user._id}`, 10, 60_000);
  const { kind, text } = z.object({ kind: z.enum(KINDS), text: z.string().trim().min(10).max(3000) }).parse(await req.json());
  const matches = await checkGrammar(text);
  const hints = matches?.length ? `\n\n[Grammar checker hints (verify):\n${matches.slice(0, 8).map((m) => `- ${m.message}`).join("\n")}]` : "";
  let result;
  try {
    result = await chatJson(
      WritingSchema,
      [
        { role: "system", content: `${WRITING_SYSTEM}\nLearner level: ${user.level}. Text type: ${kind.replace("_", " ")}.` },
        { role: "user", content: text + hints },
      ],
      "writing",
    );
  } catch (e) {
    if (e instanceof LlmOutputError) throw new HttpError(502, "bad_model_output", "The tutor could not produce feedback this time. Please try again.");
    throw e;
  }
  const doc = await Writing.create({ userId: user._id, kind, text, result });
  await logActivity(user._id, "writing", kind);
  return { id: String(doc._id), grammarEngine: matches ? "ok" : "unavailable", result };
});

export const GET = route({}, async ({ user }) => {
  const rows = await Writing.find({ userId: user._id }, { kind: 1, text: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(20).lean();
  return { items: rows.map((r) => ({ id: String(r._id), kind: r.kind, preview: (r.text ?? "").slice(0, 80), createdAt: r.createdAt })) };
});
