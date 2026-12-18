import { z } from "zod";
import { groundingNote } from "@/lib/ai/prompts";
import { rolePlayMessages, rolePlaySystem, saidTarget, SpeakTurnSchema, speakingOnly } from "@/lib/ai/speaking";
import { indicLang, indicMeaning } from "@/lib/ai/talk";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { isNativeLang, NATIVE_LANGS } from "@/lib/languages";
import { Scenario, SpeakingSession } from "@/lib/models/content";
import { checkGrammar } from "@/lib/providers/grammar";
import { streamDone, streamJson } from "@/lib/providers/stream";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";

/** Saved on the learner's turn while they must say the corrected sentence before the scene moves on. */
type Pending = {
  target: string;
  kind: "fix" | "english"; // fix = an English mistake; english = they spoke Kannada/Telugu and must say it in English
  original: string;
  pendingReply: string;
  pendingData: Record<string, unknown>;
  native_hint: string;
  why: string;
  attempts: number;
};
type StoredTurn = { role: "user" | "assistant"; text?: string; data?: unknown };

/**
 * One learner turn in a role-play.
 * - A real speaking mistake (never capital letters, punctuation or spelling) is shown visually, explained in the
 *   learner's own language, and the scene waits: the partner's reply is kept back until they say the corrected sentence.
 * - Kannada/Telugu is turned into the English sentence they should say.
 * - While a sentence is pending, attempts are checked here with no model call; `skip` lets them move on after trying.
 */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("tutor");
  limitOrThrow(`spk:${user._id}`, 30, 60_000);
  const body = z.object({ text: z.string().trim().min(1).max(800), lang: z.enum(NATIVE_LANGS).optional(), skip: z.boolean().default(false) }).parse(await req.json());
  const text = body.text;
  const lang = body.lang ?? (isNativeLang(user.supportLanguage) ? user.supportLanguage : "kn");
  const s = await SpeakingSession.findOne({ _id: oid(params.id), userId: user._id });
  if (!s || s.ended) throw new HttpError(404, "not_found", "Session not found or already finished.");

  const turns = s.turns as StoredTurn[];
  const last = turns[turns.length - 1];
  const pending = last?.role === "user" ? ((last.data as { pending?: Pending } | undefined)?.pending ?? null) : null;

  /* ---- A sentence is waiting to be said correctly ---- */
  if (pending) {
    const ok = saidTarget(pending.target, text);
    if (ok || body.skip) {
      // Release the scene: the learner's turn becomes the sentence they finally said, then the partner's kept reply.
      last.text = ok ? text : pending.original;
      last.data = { fixedFrom: pending.original, target: pending.target, attempts: pending.attempts + 1, skipped: !ok };
      turns.push({ role: "assistant", text: pending.pendingReply, data: pending.pendingData });
      s.markModified("turns");
      await s.save();
      return streamDone({ reply: pending.pendingReply, released: ok ? "correct" : "skipped", target: pending.target, issues: [], original: text });
    }
    pending.attempts += 1;
    last.data = { pending };
    s.markModified("turns");
    await s.save();
    return streamDone({ reply: "", retry: true, kind: pending.kind, target: pending.target, original: text, attempts: pending.attempts, native_hint: pending.native_hint, why: pending.why, issues: [] });
  }

  /* ---- A new turn ---- */
  const sc = s.scenarioId ? await Scenario.findById(s.scenarioId).lean() : null;
  const indic = indicLang(text);
  const english = indic ? await indicMeaning(text, indic) : null;
  const said = english ?? text;
  const history = turns.map((t) => ({ role: t.role, text: t.text ?? "" }));
  const matches = english ? [] : await checkGrammar(said);
  const system = rolePlaySystem({ title: sc?.title ?? s.scenarioTitle ?? "Conversation", persona: sc?.persona ?? "a friendly conversation partner", goal: sc?.goal }, user, lang);
  // Lower-cased so the model is not tempted to "fix" capital letters that speech recognition never sends.
  const msgs = rolePlayMessages(system, history, said.toLowerCase(), groundingNote(matches));

  return streamJson(
    SpeakTurnSchema,
    msgs,
    "speaking:turn",
    async (raw) => {
      const r = speakingOnly(raw, said);
      if (!r.reply.trim()) r.reply = "I see. Please tell me a little more.";
      const shown = r.issues.slice(0, 1);
      const raw0 = english ?? (r.corrected || null);
      // The model saw lower-cased text, so give the sentence a capital letter for the screen and the voice.
      const target = raw0 ? raw0.charAt(0).toUpperCase() + raw0.slice(1) : null;
      await Promise.all([logActivity(user._id, "speaking", s.scenarioTitle ?? ""), recordMistakes(user._id, r.issues, "speaking")]);
      if (target) {
        const p: Pending = {
          target,
          kind: english ? "english" : "fix",
          original: text,
          pendingReply: r.reply,
          pendingData: { ...r, original: said, issues: shown },
          native_hint: r.native_hint,
          why: shown[0]?.explanation_simple ?? "",
          attempts: 0,
        };
        turns.push({ role: "user", text, data: { pending: p } });
        s.markModified("turns");
        await s.save();
        return { reply: "", retry: true, kind: p.kind, target, original: text, attempts: 0, native_hint: p.native_hint, why: p.why, issues: shown, recorded: r.issues.length };
      }
      const data = { ...r, original: text, issues: [] };
      turns.push({ role: "user", text }, { role: "assistant", text: r.reply, data });
      s.markModified("turns");
      await s.save();
      return { ...data, recorded: 0 };
    },
    { maxTokens: 600 },
  );
});
