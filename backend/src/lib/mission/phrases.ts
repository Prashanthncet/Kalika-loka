/**
 * "Say after me" phrase bank for the daily mission: short, everyday SPOKEN English a college student in
 * Karnataka/Andhra really needs (greetings, college, shopping, travel, interviews, feelings, asking for help).
 * English only; the meaning in the learner's language is translated once and cached (lib/translate-cache.ts).
 * Beginner phrases are 3-7 words; higher levels get longer, more natural sentences.
 */
export const PHRASES: Record<string, string[]> = {
  beginner: [
    "Good morning, how are you?",
    "Nice to meet you.",
    "I am from a small village.",
    "I study in second year.",
    "Can you help me, please?",
    "Where is the bus stand?",
    "How much is this?",
    "I don't understand. Please repeat.",
    "Please speak slowly.",
    "Thank you very much.",
    "Sorry, I am late.",
    "May I come in, sir?",
    "I am feeling very happy today.",
    "What is your phone number?",
    "I like to play cricket.",
    "See you tomorrow.",
    "Can I sit here?",
    "I am hungry. Let's eat.",
    "What time is it now?",
    "Have a nice day.",
  ],
  elementary: [
    "Could you show me the way to the library?",
    "I usually wake up at six o'clock.",
    "I am studying computer science in college.",
    "Can I pay by UPI?",
    "Which bus goes to the railway station?",
    "I have an exam next week.",
    "Excuse me, is this seat free?",
    "I want to improve my spoken English.",
    "Can you give me a discount, please?",
    "I am not feeling well today.",
    "What did you do last weekend?",
    "My favourite subject is mathematics.",
    "Could you please send me the notes?",
    "I live in a hostel near the college.",
    "Sorry, could you say that again?",
    "I am going home for the holidays.",
    "How long does it take to get there?",
    "I would like a cup of tea, please.",
    "Let's meet in the canteen after class.",
    "I am a little nervous about the test.",
  ],
  intermediate: [
    "Could you tell me a little about the job role?",
    "I have been learning English for about a year now.",
    "I'm sorry, I didn't catch that. Could you repeat it?",
    "In my free time, I enjoy reading and playing cricket.",
    "I would like to book a ticket to Bengaluru for tomorrow.",
    "Can you suggest a good place to eat near here?",
    "I'm really excited about the college fest next week.",
    "Would it be possible to submit the assignment on Monday?",
    "I think the main problem is that we don't practise enough.",
    "Excuse me, I think there is a mistake in my bill.",
    "My strength is that I learn new things very quickly.",
    "I'm not sure I understand. Could you give me an example?",
    "I was a bit worried, but everything went well in the end.",
    "Could you help me fill in this application form?",
    "I'd like to return this shirt because it doesn't fit.",
    "If I get the chance, I want to work in a software company.",
    "Let me check my timetable and get back to you.",
    "I completely agree with you, but I have one small doubt.",
    "Thank you for your time. I really appreciate your help.",
    "Could we discuss this after the lecture, if you are free?",
  ],
  advanced: [
    "I'm a quick learner, and I enjoy solving problems in a team.",
    "Could you walk me through what a typical day looks like in this role?",
    "To be honest, public speaking used to scare me, but I've been practising every day.",
    "I see your point, but I would look at it a little differently.",
    "What I'm trying to say is that we need a clearer plan before we start.",
    "I'd really appreciate it if you could give me some feedback on my project.",
    "During my internship, I learnt how to manage my time under pressure.",
    "Would you mind explaining that once more? I want to be sure I understood it.",
    "I'm looking for a role where I can grow and take on more responsibility.",
    "If we split the work fairly, we can finish the presentation by Friday.",
    "I applied last week, and I'm just following up on the status of my application.",
    "Growing up in a village taught me to be patient and to work hard.",
    "Honestly, I think online classes are useful, but nothing beats learning face to face.",
    "Could you recommend any books or websites that would help me prepare?",
    "I understand the deadline is tight, so I'll start working on it today.",
    "One of my weaknesses is that I take on too much, but I'm learning to say no.",
    "I'm sorry for the confusion earlier. Let me explain what actually happened.",
    "In five years, I see myself leading a small team and mentoring juniors.",
    "It was a pleasure talking to you, and I look forward to hearing from you.",
    "Before we move on, can I quickly summarise what we have agreed so far?",
  ],
};

/** Days since 1970-01-01 for a YYYY-MM-DD string (UTC). */
export function dayNumber(day: string) {
  return Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
}

/** Small deterministic hash (FNV-1a) so shuffles are stable across restarts. */
export function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Seeded Fisher-Yates shuffle (mulberry32 generator). */
export function shuffled<T>(items: T[], seed: number) {
  const a = [...items];
  let t = seed >>> 0;
  const rand = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Today's warm-up phrases. Deterministic: the same level and day always give the same set. The bank is walked in
 * blocks of `n` through a shuffled order, so consecutive days within a cycle never repeat a phrase; each cycle
 * (bank size / n days) uses a fresh shuffle.
 */
export function pickPhrases(level: string, day: string, n = 5, seed = ""): string[] {
  const bank = PHRASES[level] ?? PHRASES.beginner;
  const size = Math.min(n, bank.length);
  const perCycle = Math.max(1, Math.floor(bank.length / size));
  // `seed` (the student id) gives every student their own order and their own starting day, so classmates differ.
  const d = dayNumber(day) + (seed ? hash(`o:${seed}`) % perCycle : 0);
  const cycle = Math.floor(d / perCycle);
  const slot = d - cycle * perCycle;
  return shuffled(bank, hash(`${level}:${cycle}:${seed}`)).slice(slot * size, slot * size + size);
}
