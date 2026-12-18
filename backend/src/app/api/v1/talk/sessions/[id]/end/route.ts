import { HttpError, limitOrThrow, route } from "@/lib/api";
import { reviewMessages, TalkReviewSchema } from "@/lib/ai/talk";
import { TalkSession, type TalkCorrection } from "@/lib/models/talk";
import { streamJson } from "@/lib/providers/stream";
import { markMissionStep } from "@/lib/mission";
import { oid } from "@/lib/services";
import { rememberFrom } from "@/lib/talk/memory";
import { contentWords, sessionStats, vocabStats } from "@/lib/talk/metrics";

/**
 * End a Talk session. Numbers (words, WPM, fillers, vocabulary) are measured here without the model; the model
 * streams only the short review (went well / one better sentence / practise next) and what to remember about the
 * learner, which is merged into TutorMemory.
 */
export const POST = route({}, async ({ user, params }) => {
  limitOrThrow(`talk-end:${user._id}`, 6, 60_000);
  const s = await TalkSession.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  if (s.ended) throw new HttpError(409, "already_ended", "This session already has a report.");
  const learner = s.turns.filter((t) => t.role === "user");
  if (!learner.length) throw new HttpError(400, "too_short", "Say at least one thing before ending the session.");

  const fillerWords: Record<string, number> = {};
  for (const t of learner) for (const [k, v] of Object.entries(t.fillerWords ?? {})) fillerWords[k] = (fillerWords[k] ?? 0) + v;
  const stats = sessionStats(learner.map((t) => ({ words: t.words ?? 0, durationMs: t.durationMs, fillers: t.fillers ?? 0, spoken: t.spoken })));
  const before = await TalkSession.find({ userId: user._id, _id: { $ne: s._id } }, { turns: 1 }).sort({ createdAt: -1 }).limit(20).lean();
  const seen = new Set(before.flatMap((b) => b.turns.filter((t) => t.role === "user").flatMap((t) => contentWords(t.text ?? ""))));
  const vocab = vocabStats(learner.map((t) => t.text ?? ""), seen);
  const allCorrections = s.turns.map((t) => t.correction).filter((c): c is TalkCorrection => !!c?.original);
  const corrections = allCorrections.slice(-3);
  const slips = s.turns.reduce((a, t) => a + (t.slips?.length ?? 0), 0);
  const minutes = Math.max(1, Math.round((Date.now() - new Date(s.createdAt).getTime()) / 60_000));

  return streamJson(
    TalkReviewSchema,
    reviewMessages({
      level: s.level,
      topic: s.topicLabel,
      learnerLines: learner.map((t) => t.text ?? ""),
      corrections: corrections.map((c) => `${c.original} -> ${c.corrected}`),
      fillers: stats.fillers,
      wpm: stats.wpm,
    }),
    "talk:review",
    async (r) => {
      const report = {
        went_well: r.went_well,
        better: r.better_sentence ? { original: r.better_original, better: r.better_sentence } : null,
        practise_next: r.practise_next,
        corrections,
        stats: { ...stats, minutes, range: vocab.range, unique: vocab.unique, contentWords: vocab.total },
        fillerWords,
        vocab: { newWords: vocab.newWords, overused: vocab.overused },
        savedToMistakeBook: allCorrections.length + slips,
        remembered: [...r.interests, ...r.goals, ...r.facts],
      };
      await TalkSession.updateOne({ _id: s._id }, { $set: { report, ended: true, endedAt: new Date() } });
      await rememberFrom(user._id, { interests: r.interests, goals: r.goals, facts: r.facts }, s.topicLabel);
      await markMissionStep(user._id, "conversation"); // daily mission; never throws
      return { report };
    },
    { maxTokens: 450, temperature: 0.3 },
  );
});
