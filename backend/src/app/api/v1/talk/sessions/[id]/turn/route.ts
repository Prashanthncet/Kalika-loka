import { env } from "@/lib/env";
import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { correctionFits, indicLang, indicMeaning, isEcho, repeatCheck, talkMessages, talkSystem, TalkReplySchema, TOPICS } from "@/lib/ai/talk";
import { TalkSession, type TalkTurn } from "@/lib/models/talk";
import { streamJson } from "@/lib/providers/stream";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";
import { focusFor } from "@/lib/talk/review";
import { memoryContext } from "@/lib/talk/memory";
import { countWords, fillerCount, wpm } from "@/lib/talk/metrics";

/**
 * One learner turn (spoken or typed). Streams the tutor's reply as NDJSON; at the end the turn is stored with its
 * measurements, the one clear correction and the quiet slips go to the mistake book, and the final event carries
 * the measurements: { metrics: { words, wpm, fillers, fillerWords } }.
 */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("tutor");
  limitOrThrow(`talk:${user._id}`, 12, 60_000);
  const body = z
    .object({
      text: z.string().trim().min(1).max(800),
      spoken: z.boolean().default(false),
      durationMs: z.number().int().min(0).max(300_000).nullable().default(null),
    })
    .parse(await req.json());
  const s = await TalkSession.findOne({ _id: oid(params.id), userId: user._id }, { turns: { $slice: -8 }, topic: 1, topicLabel: 1, focusCategory: 1, length: 1, ended: 1 }).lean();
  if (!s || s.ended) throw new HttpError(404, "not_found", "Session not found or already finished.");

  const w = countWords(body.text);
  const f = fillerCount(body.text);
  const metrics = { words: w, wpm: body.spoken ? wpm(w, body.durationMs) : null, fillers: f.total, fillerWords: f.byWord };
  const lastTutor = [...s.turns].reverse().find((t) => t.role === "assistant");
  const repeatState = repeatCheck(lastTutor?.target, body.text);
  const repeat = repeatState === "none" ? null : { state: repeatState, target: lastTutor!.target! };
  const indic = repeat ? null : indicLang(body.text);
  const indicEnglish = indic && env().TALK_PRETRANSLATE === "1" ? await indicMeaning(body.text, indic) : null;
  const focus = s.focusCategory ? focusFor(s.focusCategory) : null;
  const system = talkSystem({
    learner: { level: user.level ?? "beginner", supportLanguage: user.supportLanguage ?? "kn" },
    topicBrief: focus ? `${focus.topic} (practise ${focus.category.replace(/_/g, " ")}).` : (TOPICS[s.topic]?.brief ?? TOPICS.free.brief),
    focusTip: focus?.tip,
    length: s.length === "short" ? "short" : "normal",
    memory: await memoryContext(user._id),
    indic,
    indicEnglish,
    repeat,
  });
  const msgs = talkMessages(system, s.turns.map((t) => ({ role: t.role, text: t.text ?? "" })), body.text);
  const started = Date.now();

  return streamJson(
    TalkReplySchema,
    msgs,
    "talk:turn",
    async (r) => {
      // Never echo the learner's own English back as a lesson; while they retry, the target stays the same.
      if (r.teach && (repeat || isEcho(body.text, r.teach.say_it))) r.teach = null;
      // A correction that does not match what was just said (copied from an earlier turn) is dropped.
      if (r.correction && repeat?.state !== "retry" && !correctionFits(body.text, r.correction.corrected)) r.correction = null;
      if (repeat?.state === "retry" && r.correction) r.correction.corrected = repeat.target;
      const target = repeat?.state === "retry" ? repeat.target : (r.teach?.say_it ?? undefined);
      const learner: TalkTurn = { role: "user", text: body.text, spoken: body.spoken, durationMs: body.durationMs, ...metrics, at: new Date(started) };
      const tutor: TalkTurn = { role: "assistant", text: r.reply, correction: r.correction, natural: r.natural, slips: r.slips, teach: r.teach, target, kannadaHint: r.kannada_hint, latencyMs: Date.now() - started, at: new Date() };
      await TalkSession.updateOne({ _id: s._id }, { $push: { turns: { $each: [learner, tutor] } } });
      const issues = [
        ...(r.correction ? [{ category: r.correction.category, span: r.correction.original, replacement: r.correction.corrected, explanation_simple: r.correction.why || "Corrected in Talk.", example: r.natural }] : []),
        ...r.slips.map((x) => ({ category: x.category || "other", span: x.original, replacement: x.corrected, explanation_simple: "A small slip noticed during Talk.", example: "" })),
      ];
      await Promise.all([recordMistakes(user._id, issues, "talk"), logActivity(user._id, "talk", s.topicLabel).catch((e: Error) => console.error("[activity]", e.message))]);
      return { metrics, saved: issues.length, repeat: repeat?.state ?? null, teach: r.teach };
    },
    { maxTokens: 520, temperature: 0.5 },
  );
});
