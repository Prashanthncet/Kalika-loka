import { z } from "zod";
import { env } from "../env";
import { chatJson, type ChatMsg } from "../providers/llm";
import { translateToEnglish } from "../providers/aiservice";
import { normalisePhrase } from "./speaking";
import { detectScript, isNativeLang, LANGS, nativeStyle } from "../languages";

/* Talk: voice conversation partner. Small JSON, "reply" first so it can stream to the screen early. */

const str = z.string().catch("");

/** Mostly Kannada script (U+0C80-U+0CFF) and no other Indic script. */
export function isKannada(s: string) {
  const kn = (s.match(/[ಀ-೿]/g) ?? []).length;
  const otherIndic = (s.match(/[ऀ-౿ഀ-෿]/g) ?? []).length;
  return kn >= 3 && otherIndic === 0;
}
/** Which Indian language (if any) the learner wrote in, by script. Romanised Kannada/Telugu is left to the model. */
export function indicLang(s: string): "kn" | "te" | null {
  const kn = (s.match(/[\u0C80-\u0CFF]/g) ?? []).length;
  const te = (s.match(/[\u0C00-\u0C7F]/g) ?? []).length;
  if (kn < 2 && te < 2) return null;
  return kn >= te ? "kn" : "te";
}

/** English meaning of Kannada/Telugu text, so a small tutor model teaches from a reliable translation. Null if it fails (the tutor then tries alone). */
export async function indicMeaning(text: string, lang: "kn" | "te"): Promise<string | null> {
  try {
    if (env().TRANSLATION_PROVIDER === "indictrans2") return await translateToEnglish(text, lang === "kn" ? "kan_Knda" : "tel_Telu");
    const out = await chatJson(
      z.object({ english: z.string().trim().min(1).max(600) }),
      [
        { role: "system", content: `Translate the ${lang === "kn" ? "Kannada" : "Telugu"} text into simple, correct English. Keep the exact meaning. Reply with JSON only: {"english": "..."}` },
        { role: "user", content: text },
      ],
      "talk:indic-meaning",
    );
    return out.english;
  } catch {
    return null;
  }
}
const Teach = z
  .object({ meaning: str, say_it: str, note: str.optional().transform((n) => n ?? "") })
  .nullable()
  .catch(null)
  .transform((t) => (t && t.say_it.trim() ? t : null));
const Correction = z
  .object({ original: str, corrected: str, why: str, category: z.string().catch("other").optional().transform((c) => c || "other") })
  .nullable()
  .catch(null)
  .transform((c) => (c && c.original.trim() && c.corrected.trim() && c.original.trim() !== c.corrected.trim() ? c : null));

export const TalkReplySchema = z.object({
  reply: z.string().min(1),
  correction: Correction.optional().transform((c) => c ?? null),
  // Learner spoke Kannada/Telugu: what it means in English and the simple English sentence to repeat.
  teach: Teach.optional().transform((t) => t ?? null),
  natural: str.optional().transform((s) => s ?? ""),
  slips: z
    .array(z.object({ category: str, original: str, corrected: str }))
    .catch([])
    .optional()
    .transform((a) => (a ?? []).filter((s) => s.original.trim() && s.corrected.trim() && s.original !== s.corrected).slice(0, 3)),
  // Small models sometimes answer in Telugu or Devanagari script: keep the hint only if it is really Kannada.
  // Small models sometimes answer in the wrong script: keep the hint only if it is one Indian language (Kannada, Telugu or Hindi).
  kannada_hint: str.optional().transform((s) => (s && detectScript(s) && !/[a-z]{12,}/i.test(s) ? s.trim() : "")),
});
export type TalkReply = z.infer<typeof TalkReplySchema>;

export const TOPICS: Record<string, { label: string; opener: string; brief: string }> = {
  free: { label: "Free talk", opener: "Hi! What would you like to talk about today?", brief: "Anything the learner wants to talk about." },
  my_day: { label: "My day", opener: "How has your day been so far? Tell me one thing you did today.", brief: "The learner's day: routine, meals, classes, small events." },
  college: { label: "College life", opener: "How is college going these days? What is your favourite subject?", brief: "College life: classes, friends, exams, hostel, fests." },
  career: { label: "Career", opener: "What kind of job would you like after college? Why does it interest you?", brief: "Career plans, interviews, internships, skills." },
  movies: { label: "Movies & series", opener: "What is the last movie or series you really enjoyed? Tell me what it was about.", brief: "Movies, web series, actors, favourite scenes, Kannada, Telugu, Hindi and Hollywood films, OTT shows." },
  music: { label: "Music & reels", opener: "What song is stuck in your head these days? Why do you like it?", brief: "Songs, singers, playlists, concerts, trending reels and shorts." },
  gaming: { label: "Gaming", opener: "Do you play any games? What is your favourite one and why?", brief: "Mobile and PC games, BGMI, Free Fire, esports, playing with friends." },
  social: { label: "Social media & trends", opener: "Which app do you use the most, and what do you do on it?", brief: "Instagram, YouTube, WhatsApp, memes, influencers, trends, screen time." },
  tech: { label: "Tech & AI", opener: "Have you used any AI tool recently? What did you use it for?", brief: "Phones, AI tools, apps, coding, gadgets, the future of technology." },
  food: { label: "Food & street food", opener: "What is your favourite food, and where do you like to eat it?", brief: "Favourite dishes, street food, cooking, cafes, trying new food." },
  travel: { label: "Travel & trips", opener: "If you could go on a trip tomorrow, where would you go?", brief: "Dream trips, weekend getaways, trains and buses, places in Karnataka and India." },
  sports: { label: "Cricket & sports", opener: "Do you follow cricket or any other sport? Who is your favourite player?", brief: "Cricket, IPL, football, kabaddi, favourite players, playing sports." },
  startup: { label: "Money & startups", opener: "If you started a business, what would it be?", brief: "Business ideas, startups, side hustles, saving money, becoming rich." },
  hobbies: { label: "Hobbies", opener: "What do you like to do in your free time?", brief: "Hobbies: sports, music, films, games, cooking." },
};

/* ---- Repeat practice: after "say it in English" the learner must repeat it, and is corrected until it is right ---- */
const norm = (s: string) => normalisePhrase(s).split(" ").filter(Boolean); // expands contractions: "I'm" = "I am"

/** Share of the longer sentence covered by the longest common run of words (0..1). */
function overlap(a: string[], b: string[]) {
  if (!a.length || !b.length) return 0;
  const m: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = a[i - 1] === b[j - 1] ? m[i - 1][j - 1] + 1 : Math.max(m[i - 1][j], m[i][j - 1]);
  return m[a.length][b.length] / Math.max(a.length, b.length);
}

/** Compares what the learner said with the sentence they were asked to repeat. */
export function repeatCheck(target: string | undefined, said: string): "correct" | "retry" | "none" {
  if (!target) return "none";
  const t = norm(target);
  const s = norm(said);
  const r = overlap(t, s);
  if (r >= 0.9) return "correct";
  return r >= 0.4 ? "retry" : "none";
}

/**
 * True when a correction is really about what the learner just said. A fast model sometimes repeats the previous
 * turn's correction ("My brother is working…") under an unrelated, correct sentence; that must not be shown.
 */
export function correctionFits(said: string, corrected: string) {
  return overlap(norm(said), norm(corrected)) >= 0.35;
}

/** True when the "teach" card only repeats what the learner already said in English (the model sometimes does this). */
export function isEcho(said: string, sayIt: string) {
  const a = norm(said).join(" ");
  const b = norm(sayIt).join(" ");
  return !!a && !!b && (a === b || overlap(norm(said), norm(sayIt)) >= 0.85);
}

export type TalkLearner = { level: string; supportLanguage: string; goal?: string };

export function talkSystem(o: { learner: TalkLearner; topicBrief: string; focusTip?: string; length: "short" | "normal"; memory: string; indic?: "kn" | "te" | null; indicEnglish?: string | null; repeat?: { state: "correct" | "retry"; target: string } | null }) {
  const len = o.length === "short" ? "ONE short sentence, then one short follow-up question" : "at most TWO short sentences, then one follow-up question";
  const sl = isNativeLang(o.learner.supportLanguage) ? o.learner.supportLanguage : null;
  const L = sl ? LANGS[sl] : null;
  const kn = sl && L ? `If there is a correction, "kannada_hint" is ONE short sentence in ${L.name} (${L.name} script) explaining it; otherwise "".\n${nativeStyle(sl)}` : '"kannada_hint" is always "".';
  return [
    `You are Akshara, a warm, patient English conversation partner for a Kannada-speaking college student in India. Level: ${o.learner.level}. Use simple words for beginners.`,
    `Topic: ${o.topicBrief}`,
    o.focusTip ? `Today's focus: ${o.focusTip} Steer gently so the learner uses it.` : "",
    o.memory,
    `${o.indic ? `IMPORTANT: the learner's last message is in ${o.indic === "kn" ? "Kannada" : "Telugu"}. Do NOT reply in that language. ${o.indicEnglish ? `A reliable English translation of it is: "${o.indicEnglish}". Base "teach.meaning" on it and write "say_it" as a simple version of it. ` : ""}Set "teach" and use "reply" for ONE short friendly English sentence of praise plus asking them to repeat the English sentence now (the screen shows and speaks "say_it", so do not repeat it in "reply"). No "correction" for this message.` : ""}
${
      o.repeat?.state === "correct"
        ? `The learner was asked to repeat "${o.repeat.target}" in English and said it CORRECTLY. Praise them in ONE short sentence, then ask a NEW follow-up question about the topic. "teach" and "correction" MUST be null.`
        : o.repeat?.state === "retry"
          ? `The learner is trying to repeat "${o.repeat.target}" in English but did not say it correctly yet. Set "correction" to {"original": their exact words, "corrected": "${o.repeat.target}", "why": max 12 simple words on what to fix, "category": ...}. "reply" is ONE short encouraging sentence ending with "Say it once more." Do NOT ask a new question and do NOT move on. "teach" MUST be null.`
          : ""
    }
Rules:
- "teach": ONLY when the learner's last message contains Kannada or Telugu (in that script, or romanised like "naanu college ge hogtini"). If the message is English, even with mistakes, "teach" MUST be null: use "correction" for English mistakes. {"meaning": what they said, in plain English, "say_it": ONE simple correct English sentence they can repeat (level ${o.learner.level}), "note": max 12 simple words on one useful word or pattern}. Otherwise null.
- If they MIX English with Kannada/Telugu: teach the other-language part, and still correct the English part.
- "reply": react to what they said like a friend (${len}). ALWAYS end with a question. Do not correct inside the reply. Plain text for speaking aloud: no emojis, no lists.
- "correction": AT MOST ONE clear, important grammar mistake from the learner's LAST message: {"original": their exact words, "corrected": fixed words, "why": max 12 simple words, "category": one of tense|articles|prepositions|subject_verb_agreement|word_order|plurals|pronouns|word_choice|other}. null if the message is fine. Never correct style or punctuation; ignore speech-recognition mistakes like missing commas or capitals.
- "slips": up to 3 smaller mistakes not in "correction": [{"category": same list, "original": words, "corrected": words}]. [] if none.
- "natural": how a fluent speaker would say their last message, only if clearly more natural; else "".
- ${kn}
Reply with ONLY JSON: {"reply": "...", "correction": null, "slips": [], "natural": "", "teach": null, "kannada_hint": ""}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function talkMessages(system: string, history: { role: "user" | "assistant"; text: string }[], message: string): ChatMsg[] {
  return [
    { role: "system", content: system },
    ...history.slice(-8).map((t) => ({ role: t.role, content: t.text }) as ChatMsg),
    { role: "user", content: message },
  ];
}

/* End-of-session review (+ what to remember, in the same call to save a model round-trip). */
export const TalkReviewSchema = z.object({
  went_well: z.string().min(1),
  better_original: str.optional().transform((s) => s ?? ""),
  better_sentence: str.optional().transform((s) => s ?? ""),
  practise_next: str.optional().transform((s) => s ?? ""),
  interests: z.array(z.string()).catch([]).optional().transform((a) => (a ?? []).slice(0, 4)),
  goals: z.array(z.string()).catch([]).optional().transform((a) => (a ?? []).slice(0, 3)),
  facts: z.array(z.string()).catch([]).optional().transform((a) => (a ?? []).slice(0, 3)),
});
export type TalkReview = z.infer<typeof TalkReviewSchema>;

export function reviewMessages(o: { level: string; topic: string; learnerLines: string[]; corrections: string[]; fillers: number; wpm: number | null }): ChatMsg[] {
  const lines = o.learnerLines.slice(-12).map((l, i) => `${i + 1}. ${l.slice(0, 240)}`).join("\n");
  return [
    {
      role: "system",
      content: `You review a short English conversation by a ${o.level} Kannada-speaking college student. Write TO the student ("you"), kind, specific and brief.
Reply with ONLY JSON:
{"went_well": "1-2 sentences on what they did well, quoting something they said",
 "better_original": "one sentence they said (exact words)",
 "better_sentence": "that sentence said better, natural and correct",
 "practise_next": "one short, concrete thing to practise next",
 "interests": ["hobbies or things they said they like, 1-3 words each"],
 "goals": ["future plans or goals they stated"],
 "facts": ["lasting facts about them, e.g. 'studies BCom in Mysuru'"]}
Lists may be empty, and usually are. Only include what the learner clearly said about themselves; never one-off events (an exam yesterday) or topics they only mentioned.`,
    },
    {
      role: "user",
      content: `Topic: ${o.topic}\nWhat the learner said:\n${lines}\n\nCorrections already given: ${o.corrections.join(" | ") || "none"}\nFiller words counted: ${o.fillers}. Speaking speed: ${o.wpm ? `${o.wpm} words per minute` : "not measured"}.`,
    },
  ];
}
