import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { coachSystem, CoachReplySchema, countWords, detectStage, guardReply, isWriteForMeRequest, refusal, TASKS } from "@/lib/ai/writing";
import { WritingCoachSession, type CoachTask } from "@/lib/models/games";
import { streamJson } from "@/lib/providers/stream";
import { logActivity, oid, requireFlag } from "@/lib/services";

const body = z.object({ draft: z.string().max(6000).default(""), message: z.string().trim().max(600).default("") });

/** Same NDJSON wire format as streamJson, for replies that need no model call. */
const doneStream = (data: unknown) =>
  new Response(JSON.stringify({ t: "done", data }) + "\n", { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * One coaching round: save the draft as a new version (if it changed), detect the stage,
 * then stream ONE next step + ONE guiding question. "Write it for me" gets a kind refusal without a model call.
 */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("writing");
  const { draft, message } = body.parse(await req.json());
  const s = await WritingCoachSession.findOne({ _id: oid(params.id), userId: user._id });
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  if (!draft.trim() && !message) throw new HttpError(400, "empty", "Write something or ask the coach a question.");
  const task = s.task as CoachTask;
  const last = s.drafts[s.drafts.length - 1];
  const stage = detectStage(draft, TASKS[task].target, last && last.text.trim() !== draft.trim() ? last.words : (s.drafts[s.drafts.length - 2]?.words ?? 0));
  if (draft.trim() && (!last || last.text.trim() !== draft.trim())) {
    s.drafts.push({ text: draft, words: countWords(draft), stage, at: new Date() });
    if (s.drafts.length > 30) s.drafts.splice(0, s.drafts.length - 30);
  }
  s.stage = stage;
  if (message) s.turns.push({ role: "user", text: message, at: new Date() });

  if (message && isWriteForMeRequest(message)) {
    const data = refusal(task, stage);
    s.turns.push({ role: "assistant", data, at: new Date() });
    await s.save();
    return doneStream({ ...data, version: s.drafts.length });
  }

  limitOrThrow(`coach:${user._id}`, 8, 60_000);
  await s.save();
  const lastAssistant = [...s.turns].reverse().find((t) => t.role === "assistant" && t.data) as { data?: { step?: string } } | undefined;
  const messages = [
    { role: "system" as const, content: coachSystem({ task, stage, level: user.level, supportLanguage: user.supportLanguage, topic: s.topic, lastStep: lastAssistant?.data?.step }) },
    { role: "user" as const, content: `${draft.trim() ? `My current text (${countWords(draft)} words):\n"""\n${draft.trim()}\n"""` : "I have not written anything yet."}${message ? `\nMy question: ${message}` : ""}` },
  ];
  const id = s._id;
  return streamJson(
    CoachReplySchema,
    messages,
    "writing:coach",
    async (reply) => {
      const safe = guardReply(reply);
      const data = { ...safe, stage, refused: false };
      await WritingCoachSession.updateOne({ _id: id, userId: user._id }, { $push: { turns: { role: "assistant", data, at: new Date() } } });
      await logActivity(user._id, "writing", "coach");
      return { note: safe.note, stage, refused: false, version: s.drafts.length };
    },
    { maxTokens: 400 },
  );
});
