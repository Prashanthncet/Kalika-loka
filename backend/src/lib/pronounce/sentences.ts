/** Short everyday sentences for shadowing and dictation (Indian college and work life). */
export type DrillSentence = { id: string; text: string; level: "beginner" | "elementary" | "intermediate" | "advanced"; focus?: string };

const S = (prefix: string, list: [DrillSentence["level"], string, string?][]): DrillSentence[] =>
  list.map(([level, text, focus], i) => ({ id: `${prefix}${i + 1}`, level, text, focus }));

export const SHADOWING: DrillSentence[] = S("sh", [
  ["beginner", "Good morning, how are you today?", "rising question tone"],
  ["beginner", "I live in a small town near Mysuru.", "v in live"],
  ["beginner", "Could you please say that again?", "polite request"],
  ["elementary", "I usually take the bus to college at eight.", "linking: take the"],
  ["elementary", "Three of my friends are very good at sports.", "th in three"],
  ["elementary", "We went to the west side of the city.", "w in went, west"],
  ["intermediate", "I would like to work in a software company.", "w and v"],
  ["intermediate", "Thank you for giving me this opportunity.", "th in thank"],
  ["intermediate", "I think I can finish the project by Friday.", "th, f"],
  ["advanced", "One of my strengths is that I learn quickly from feedback.", "word stress: STRENGTHS, FEEDback"],
  ["advanced", "Could you tell me more about the training programme?", "intonation"],
  ["advanced", "I have experience working in a team under pressure.", "ex-PE-ri-ence"],
]);

export const DICTATION: DrillSentence[] = S("dc", [
  ["beginner", "My name is Kiran and I study commerce."],
  ["beginner", "The library is open from nine to five."],
  ["beginner", "Please bring your ID card tomorrow."],
  ["elementary", "Our exam starts on the third of March."],
  ["elementary", "She bought a ticket for the night train."],
  ["elementary", "I have a fever, so I cannot come today."],
  ["intermediate", "The interview will be held in the seminar hall."],
  ["intermediate", "Submit the assignment before the end of the week."],
  ["intermediate", "He was late because the bus broke down."],
  ["advanced", "Fresh graduates should practise answering common questions."],
  ["advanced", "The company offers training for the first three months."],
  ["advanced", "I would appreciate it if you could extend the deadline."],
]);
