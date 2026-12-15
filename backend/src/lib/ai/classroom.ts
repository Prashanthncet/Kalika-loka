import { isNativeLang, LANGS, nativeStyle, type NativeLang } from "../languages";
import type { ChatMsg } from "../providers/llm";
import type { OutlineScene, SceneType } from "../classroom/schema";

/**
 * Classroom prompts. The model is a 4B CPU model (~7 tokens/s): every prompt asks for few, short fields
 * so a scene finishes in ~20-40 s. Cast: Ms. Kavya (teacher), Arjun (curious, asks "why"),
 * Meera (sometimes confused, asks for an example).
 */
export type ClassLearner = { level: string; supportLanguage: string; name?: string };

const CAST = `You write an English class for college students in Karnataka, India. Teacher: Ms. Kavya (warm, clear).
Classmates: Arjun (curious, asks "why") and Meera (sometimes confused, asks for an example).
Use simple English matched to the level. Indian contexts (college, canteen, bus, interview) are welcome. No markdown.`;

const knNote = (l: ClassLearner, field = "kn") =>
  l.supportLanguage === "kn" ? `"${field}": ONE short helpful line in Kannada script.` : `"${field}": "".`;

const excerpt = (source?: string, n = 1800) => (source ? `\nSource text to teach from (stay faithful to it):\n"""${source.slice(0, n)}"""` : "");

export function outlineMessages(a: { topic: string; level: string; types: SceneType[]; source?: string; sourceTitle?: string }): ChatMsg[] {
  const list = a.types.map((t, i) => `${i + 1}. ${t}`).join(", ");
  return [
    {
      role: "system",
      content: `${CAST}
Plan a short lesson. Reply with ONLY JSON: {"title": string, "scenes": [{"title": string, "goal": string}]}
Exactly ${a.types.length} scenes in this order of scene types: ${list}.
slide = explain key ideas; whiteboard = worked examples step by step; quiz = check understanding; discussion = the student speaks.
Titles under 7 words. Goals under 15 words.`,
    },
    { role: "user", content: `Topic: ${a.topic}${a.sourceTitle ? ` (from "${a.sourceTitle}")` : ""}\nLevel: ${a.level}${excerpt(a.source, 1500)}` },
  ];
}

const SHAPES: Record<SceneType, (l: ClassLearner) => string> = {
  slide: (l) => `Reply with ONLY JSON:
{"heading": string, "bullets": [string] (2-4 short bullets), "example": string (one example sentence),
 "narration": string (what Ms. Kavya says, 40-70 words, friendly, explains the bullets),
 "aside": {"who": "Arjun" or "Meera", "q": string (the classmate's short question), "a": string (Ms. Kavya's short answer)},
 ${knNote(l)}}`,
  whiteboard: (l) => `Reply with ONLY JSON:
{"heading": string, "steps": [{"write": string (what goes on the board, under 12 words), "say": string (what Ms. Kavya says, under 30 words)}] (3-5 steps),
 "aside": {"who": "Arjun" or "Meera", "q": string, "a": string},
 ${knNote(l)}}`,
  quiz: () => `Reply with ONLY JSON:
{"questions": [{"q": string, "options": [4 short strings], "answer": the exact text of the correct option, "why": string (one sentence)}]} (exactly 3 questions)
Only one option may be correct. Vary the position of the correct option.`,
  discussion: (l) => `Reply with ONLY JSON:
{"prompt": string (one open question Ms. Kavya asks the student to answer in 2-3 sentences),
 "turns": [{"name": "Arjun" or "Meera", "line": string (under 30 words)}] (2 turns: classmates answer first, one small natural mistake is fine for Meera),
 ${knNote(l)}}`,
};

const MAX_TOKENS: Record<SceneType, number> = { slide: 380, whiteboard: 420, quiz: 460, discussion: 300 };
export const sceneMaxTokens = (t: SceneType) => MAX_TOKENS[t];

export function sceneMessages(a: { lessonTitle: string; topic: string; scene: OutlineScene; index: number; total: number; outline: OutlineScene[]; learner: ClassLearner; source?: string }): ChatMsg[] {
  const plan = a.outline.map((s, i) => `${i + 1}. ${s.title}`).join("; ");
  return [
    { role: "system", content: `${CAST}\nLearner level: ${a.learner.level}.\n${SHAPES[a.scene.type](a.learner)}${a.learner.supportLanguage === "kn" && a.scene.type !== "quiz" ? `\n${nativeStyle("kn")}` : ""}` },
    {
      role: "user",
      content: `Lesson: ${a.lessonTitle} (topic: ${a.topic}). Plan: ${plan}.
Write scene ${a.index + 1} of ${a.total}, a ${a.scene.type} titled "${a.scene.title}". Goal: ${a.scene.goal || a.scene.title}.${excerpt(a.source, 1200)}`,
    },
  ];
}

/** Language of the student's help: their support language, Kannada when unset/English. */
export const helpLang = (supportLanguage: string): NativeLang => (isNativeLang(supportLanguage) ? supportLanguage : "kn");

/** Token budget for a teacher reply: Indic scripts cost many tokens, so the explain-in-language mode gets more. */
export const teacherMaxTokens = (explainIn?: boolean) => (explainIn ? 1200 : 600);

/** "Raise hand" question or a discussion answer, grounded in the current scene. */
export function teacherMessages(a: { mode: "ask" | "discuss"; lessonTitle: string; sceneSummary: string; text: string; learner: ClassLearner; explainIn?: boolean }): ChatMsg[] {
  const lang = helpLang(a.learner.supportLanguage);
  const L = LANGS[lang];
  const style = nativeStyle(lang);
  const understand = `The student may write in English, ${L.name}, or another Indian language (speech-to-text): understand all of it.`;
  const line = `then, on a new final line, ONE short natural spoken ${L.name} line (${L.name} script) that restates the key point.`;
  let task: string;
  if (a.mode === "discuss") {
    task = `The student answered the discussion question (the answer may be partly in ${L.name}: gently show the English version). As Ms. Kavya, reply in English in under 70 words: praise one specific thing, gently fix at most 2 real English mistakes (quote the fix), and give one better way to say it; ${line}\n${understand}\n${style}`;
  } else if (a.explainIn) {
    task = `The student asked you to explain in ${L.name}. Reply as Ms. Kavya mostly in natural spoken ${L.name} (${L.name} script), friendly teacher voice, about 80-110 words. Give 1 everyday example from rural or college life (bus, canteen, mobile phone, farm, cricket, etc.). Keep the key English words in English (written as spoken) so the student learns them. Finish with one last line in English the student can repeat, exactly in this form: Say it in English: "<one simple sentence, one of the English sentences from your example>"\n${understand}\n${style}`;
  } else {
    task = `The student raised a hand and asked a question. Answer as Ms. Kavya in simple English, under 70 words, with one example that ties back to the current scene (if off-topic, answer briefly and connect it back to the lesson); ${line}\n${understand} Even if they asked in ${L.name}, give the English answer.\n${style}`;
  }
  return [
    { role: "system", content: `${CAST}\nLearner level: ${a.learner.level}.\n${task}\nPlain text only, speak directly to the student.` },
    { role: "user", content: `Lesson: ${a.lessonTitle}\nCurrent scene: ${a.sceneSummary}\nStudent: ${a.text}` },
  ];
}

/* ---------- Debate ---------- */
export type DebateTurn = { speaker: "moderator" | "opponent" | "student"; text: string };

export function opponentMessages(a: { motion: string; studentSide: "for" | "against"; turns: DebateTurn[]; level: string; round: number; rounds: number }): ChatMsg[] {
  const mySide = a.studentSide === "for" ? "AGAINST" : "FOR";
  const msgs: ChatMsg[] = [
    {
      role: "system",
      content: `You are Rohan, a friendly college debater in India. Motion: "${a.motion}". You argue ${mySide} the motion.
Speak in under 60 words, simple ${a.level}-level English, one clear argument with a reason or example. ${a.turns.some((t) => t.speaker === "student") ? "First answer the student's last point, then add your point." : "This is your opening speech."}
${a.round >= a.rounds ? "This is your closing speech: sum up in 2 sentences." : ""}Plain text only, no lists, no name label.`,
    },
  ];
  for (const t of a.turns.slice(-6)) {
    if (t.speaker === "moderator") continue;
    msgs.push({ role: t.speaker === "opponent" ? "assistant" : "user", content: t.text });
  }
  if (msgs[msgs.length - 1].role !== "user") msgs.push({ role: "user", content: "(Your turn to speak.)" });
  return msgs;
}

export function debateFeedbackMessages(a: { motion: string; studentSide: string; studentLines: string[]; level: string; supportLanguage: string }): ChatMsg[] {
  return [
    {
      role: "system",
      content: `You are the moderator of a student debate and an English coach. Judge the student's ENGLISH and arguing skills, kindly.
Reply with ONLY JSON: {"summary": string (2-3 sentences to the student), "strengths": [string] (1-2),
 "phrases": [string] (3-4 useful debate phrases they could use next time, e.g. "I see your point, but..."),
 "corrections": [{"original": string (exact words the student wrote), "corrected": string, "why": string (short), "category": string (e.g. verb_tense, article, preposition, word_choice)}] (0-2, only real mistakes)}
Do not invent mistakes. Do not score pronunciation.`,
    },
    { role: "user", content: `Motion: ${a.motion}\nStudent argued: ${a.studentSide}\nLevel: ${a.level}\nStudent's speeches:\n${a.studentLines.map((l, i) => `${i + 1}. ${l}`).join("\n")}` },
  ];
}
