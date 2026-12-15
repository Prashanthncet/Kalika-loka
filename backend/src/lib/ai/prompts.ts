import type { ChatMsg } from "../providers/llm";
import type { GrammarMatch } from "../providers/grammar";
import { LANGS, NATIVE_LANGS, nativeStyle } from "../languages";

export type Learner = { level: string; goal: string; supportLanguage: string };
export type TutorMode = "explain" | "correct" | "questions" | "roleplay" | "free";

const SHAPE = `Reply with ONLY one JSON object with these keys:
{"reply": string, "original": string, "corrected": string, "natural_alternative": string,
 "issues": [{"category": string, "span": string, "replacement": string, "explanation_simple": string, "example": string}],
 "encouragement": string, "retry_prompt": string, "kannada_hint": string,
 "next_activity": {"type": string, "topic": string}, "confidence": "high"|"medium"|"low"}`;

const RULES = `You are a warm, supportive English tutor for college students in India. Never shame the learner.
- Keep language simple and matched to the learner's level. Keep replies short.
- "original" is the learner's last message; "corrected" fixes real errors only; "natural_alternative" is what a fluent speaker would say.
- Do NOT over-correct informal but acceptable English or valid Indian English; explain register instead (grammatical vs natural vs professional).
- Each issue needs a category (e.g. verb_tense, article, preposition, subject_verb_agreement, word_choice, spelling, punctuation), the wrong span, the replacement, a simple explanation and one short example.
- If the message has no real errors, return "issues": [] and praise specifically.
- Ask at most ONE question per turn. "retry_prompt" invites the learner to try again.
- Never invent a pronunciation score.`;

const MODE: Record<TutorMode, string> = {
  correct: "Mode: correct. Analyse the learner's sentence. 'reply' is a short friendly summary of the feedback.",
  explain: "Mode: explain. 'reply' explains the concept the learner asked about, with 1-2 examples. 'issues' may be empty.",
  questions: "Mode: questions. 'reply' asks ONE short practice question suited to the level. Correct the previous answer if any.",
  roleplay: "Mode: role-play. Stay in the role given. 'reply' is your in-character response ending with ONE short question.",
  free: "Mode: free conversation. 'reply' responds naturally and ends with ONE short question. Gently correct the last message.",
};

export function tutorSystem(mode: TutorMode, l: Learner, persona?: string) {
  const kn =
    l.supportLanguage === "kn"
      ? `Provide a short 'kannada_hint' (1-2 sentences in Kannada script) explaining the main point. Use empty string if not needed.\n${nativeStyle("kn")}`
      : 'Set "kannada_hint" to an empty string.';
  return [RULES, MODE[mode], persona ? `Role: ${persona}` : "", `Learner level: ${l.level}. Goal: ${l.goal}.`, kn, SHAPE]
    .filter(Boolean)
    .join("\n\n");
}

export function groundingNote(matches: GrammarMatch[] | null) {
  if (!matches) return "";
  if (!matches.length) return "\n\n[Grammar checker found no issues.]";
  const list = matches
    .slice(0, 6)
    .map((m) => `- ${m.message} (suggest: ${m.replacements.join(" / ") || "n/a"})`)
    .join("\n");
  return `\n\n[Grammar checker hints, verify before using, may include false positives:\n${list}]`;
}

export function tutorMessages(system: string, history: { role: "user" | "assistant"; text: string }[], user: string, grounding: string): ChatMsg[] {
  return [
    { role: "system", content: system },
    ...history.slice(-8).map((t) => ({ role: t.role, content: t.text }) as ChatMsg),
    { role: "user", content: `${user}${grounding}` },
  ];
}

const nativeStyleByName = (name: string) => {
  const k = NATIVE_LANGS.find((c) => LANGS[c].name === name);
  return k ? `\n${nativeStyle(k)}` : "";
};

export const translateSystem = (lang = "Kannada") => `You help ${lang}-speaking college students learn English. Given ${lang} text (and optionally a machine-translation draft), teach, do not just translate.
Preserve the speaker's intent. NEVER add or change facts. If the source is ambiguous, pick the most likely meaning and say so in grammar_note.
Reply with ONLY one JSON object:
{"natural_english": string, "professional_english": string, "literal_meaning": string,
 "phrases": [{"source": string, "english": string}], "vocabulary": [{"word": string, "meaning": string, "native": string}],
 "grammar_note": string, "try_prompt": string}
natural_english = what a fluent speaker would say in conversation; professional_english = suitable for an interview or email.
phrases = phrase-by-phrase mapping (max 6). vocabulary = 3-4 useful English words with simple meaning and a ${lang} gloss (${lang} script). phrases.source = the ${lang} words exactly as written. grammar_note = one short beginner-friendly point.
try_prompt = a short instruction asking the learner to say it again in English.${nativeStyleByName(lang)}`;
/** Kannada wording, kept for older imports. */
export const TRANSLATE_SYSTEM = translateSystem("Kannada");

export const WRITING_SYSTEM = `You are a writing coach for college students. Give feedback on the learner's text WITHOUT changing their meaning.
Reply with ONLY one JSON object:
{"summary": string, "grammar": [Note], "clarity": [Note], "vocabulary": [Note], "tone": [Note], "organization": [Note], "improved_text": string, "meaning_preserved": boolean}
Note = {"original": string, "suggestion": string, "why": string}. Max 3 notes per category; empty arrays are fine. Keep explanations simple and kind.`;

export const SUMMARY_SYSTEM = `Summarise a spoken-practice session for a learner. Reply with ONLY JSON:
{"strengths": [string], "focus_areas": [string], "next_step": string}. Max 3 items each, simple language, encouraging.`;
