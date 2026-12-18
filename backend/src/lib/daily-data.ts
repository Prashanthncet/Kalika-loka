/** Daily English content. English-only on purpose: the learner's-language gloss is produced on demand by the translator
 *  (no unreviewed Kannada/Telugu/Hindi text is shipped). Drafted for development, needs educator review (PRD section 11). */
export type DailyPhrase = { phrase: string; meaning: string; example: string; situation: string };

export const DAILY_PHRASES: DailyPhrase[] = [
  { phrase: "Could you please repeat that?", meaning: "A polite way to ask someone to say it again.", example: "Sorry, could you please repeat that?", situation: "Classroom" },
  { phrase: "I'm looking forward to it.", meaning: "I am happy and excited about something that will happen.", example: "The trip is on Friday. I'm looking forward to it.", situation: "Everyday" },
  { phrase: "Let me think about it.", meaning: "I need some time before I decide.", example: "Let me think about it and tell you tomorrow.", situation: "Everyday" },
  { phrase: "That makes sense.", meaning: "I understand your reason.", example: "Oh, I see. That makes sense.", situation: "Conversation" },
  { phrase: "I'd like to introduce myself.", meaning: "A polite start when you meet someone new.", example: "Good morning. I'd like to introduce myself. I'm Anu.", situation: "Interview" },
  { phrase: "Thank you for your time.", meaning: "Said politely at the end of a meeting or interview.", example: "Thank you for your time. It was a pleasure to meet you.", situation: "Interview" },
  { phrase: "Could you explain that in a simpler way?", meaning: "Ask for an easier explanation.", example: "I'm a little confused. Could you explain that in a simpler way?", situation: "Classroom" },
  { phrase: "I'm not sure I understand.", meaning: "A polite way to say you did not follow.", example: "I'm not sure I understand the second step.", situation: "Classroom" },
  { phrase: "It was nice talking to you.", meaning: "Said when a conversation ends.", example: "It was nice talking to you. See you tomorrow!", situation: "Conversation" },
  { phrase: "Let's get started.", meaning: "Time to begin.", example: "Everyone is here, so let's get started.", situation: "Work" },
  { phrase: "I'll get back to you.", meaning: "I will answer you later.", example: "I don't have the answer now, but I'll get back to you.", situation: "Work" },
  { phrase: "Sorry for the delay.", meaning: "Apologise for being late with a reply or work.", example: "Sorry for the delay. Here is my assignment.", situation: "Work" },
  { phrase: "No problem at all.", meaning: "A friendly reply to thanks or sorry.", example: "Thanks for waiting. No problem at all.", situation: "Everyday" },
  { phrase: "Would you mind helping me?", meaning: "A very polite request for help.", example: "Would you mind helping me with this form?", situation: "Everyday" },
  { phrase: "I completely agree with you.", meaning: "I have the same opinion.", example: "I completely agree with you. Teamwork matters.", situation: "Discussion" },
  { phrase: "I see your point, but...", meaning: "A polite way to disagree.", example: "I see your point, but I think we need more time.", situation: "Discussion" },
  { phrase: "In my opinion,", meaning: "Starts your own view.", example: "In my opinion, mobile phones help students learn.", situation: "Discussion" },
  { phrase: "To be honest,", meaning: "Start of a frank, true statement.", example: "To be honest, I was nervous before the exam.", situation: "Conversation" },
  { phrase: "I'm good at teamwork.", meaning: "A strength you can say in an interview.", example: "I'm good at teamwork. In my project, we divided the tasks well.", situation: "Interview" },
  { phrase: "I'm a quick learner.", meaning: "I learn new things fast.", example: "I'm a quick learner, so I can pick up new tools easily.", situation: "Interview" },
  { phrase: "Could you give me an example?", meaning: "Ask for an example to understand better.", example: "Could you give me an example of a passive sentence?", situation: "Classroom" },
  { phrase: "I'm on my way.", meaning: "I am travelling to you now.", example: "I'm on my way. I'll be there in ten minutes.", situation: "Everyday" },
  { phrase: "Take your time.", meaning: "There is no hurry.", example: "Take your time. I'll wait.", situation: "Everyday" },
  { phrase: "It depends on the situation.", meaning: "The answer is not always the same.", example: "Is homework useful? It depends on the situation.", situation: "Discussion" },
  { phrase: "As far as I know,", meaning: "Based on what I know, but I may not know everything.", example: "As far as I know, the class starts at ten.", situation: "Conversation" },
  { phrase: "Sorry to interrupt, but...", meaning: "A polite way to speak while someone else is talking.", example: "Sorry to interrupt, but the bus is here.", situation: "Conversation" },
  { phrase: "Let me clarify.", meaning: "I will explain more clearly.", example: "Let me clarify what I meant.", situation: "Work" },
  { phrase: "Please feel free to ask.", meaning: "You are welcome to ask questions.", example: "If you have doubts, please feel free to ask.", situation: "Presentation" },
  { phrase: "I really appreciate your help.", meaning: "A warm way to say thank you.", example: "I really appreciate your help with my project.", situation: "Everyday" },
  { phrase: "See you soon!", meaning: "A friendly goodbye when you will meet again.", example: "Bye! See you soon!", situation: "Everyday" },
];

export type InterviewQ = { id: string; category: "HR" | "Behavioural" | "Fresher" | "Closing"; question: string; tip: string; starter: string };

export const INTERVIEW_QUESTIONS: InterviewQ[] = [
  { id: "tell-me-about-yourself", category: "HR", question: "Tell me about yourself.", tip: "Name, what you study, one strength, your goal. About one minute.", starter: "My name is ___. I am studying ___ at ___. I am good at ___. I would like to ___." },
  { id: "strengths", category: "HR", question: "What are your strengths?", tip: "Pick two real strengths and give one small example for each.", starter: "My main strength is ___. For example, ___." },
  { id: "weakness", category: "HR", question: "What is your weakness?", tip: "Be honest, pick a small one, and say how you are improving it.", starter: "Sometimes I ___. To improve, I ___." },
  { id: "hire-you", category: "HR", question: "Why should we hire you?", tip: "Link your skill to what the company needs. Be confident, not boastful.", starter: "I am a hard-working learner and I ___. I believe I can help your team by ___." },
  { id: "five-years", category: "HR", question: "Where do you see yourself in five years?", tip: "Show you want to grow and learn. Do not say you want their job.", starter: "In five years I would like to ___ and take more responsibility." },
  { id: "why-company", category: "HR", question: "Why do you want to work here?", tip: "Mention one thing you know about the company and why it interests you.", starter: "I want to work here because ___, and I want to learn ___." },
  { id: "teamwork", category: "Behavioural", question: "Tell me about a time you worked in a team.", tip: "STAR: Situation, Task, Action, Result. Say what YOU did.", starter: "In my ___ project (Situation), my task was ___ (Task). I ___ (Action). As a result, ___ (Result)." },
  { id: "challenge", category: "Behavioural", question: "Tell me about a challenge you faced and how you solved it.", tip: "STAR again. End with what you learned.", starter: "I faced a problem when ___. I decided to ___. In the end ___. I learned ___." },
  { id: "mistake", category: "Behavioural", question: "Tell me about a mistake you made.", tip: "Own it, fix it, learn from it. Do not blame others.", starter: "Once I ___. I fixed it by ___. Now I always ___." },
  { id: "pressure", category: "Behavioural", question: "How do you handle pressure?", tip: "Give a method: plan, prioritise, ask for help. Add a short example.", starter: "When there is pressure, I first ___. Then I ___. For example, ___." },
  { id: "final-year-project", category: "Fresher", question: "Tell me about your final-year project.", tip: "Problem, your role, tools, result. Use simple words.", starter: "My project is about ___. My role was ___. We used ___. The result was ___." },
  { id: "why-course", category: "Fresher", question: "Why did you choose this course?", tip: "Give a real reason and link it to your career goal.", starter: "I chose this course because ___. It helps me to ___." },
  { id: "hobbies", category: "Fresher", question: "What are your hobbies?", tip: "One or two hobbies, and what they teach you.", starter: "I enjoy ___. It helps me ___." },
  { id: "relocate", category: "Fresher", question: "Are you willing to relocate?", tip: "Answer clearly. Yes or a polite, honest condition.", starter: "Yes, I am open to relocating because ___." },
  { id: "motivation", category: "Closing", question: "What motivates you?", tip: "Something genuine: learning, helping, growing. Add an example.", starter: "I am motivated by ___. For example, ___." },
  { id: "questions-for-us", category: "Closing", question: "Do you have any questions for us?", tip: "Always ask one. It shows interest.", starter: "Yes. What does a typical day look like for a new joiner in this role?" },
];

/** Same item for everyone on a given UTC day; moves on at midnight. */
export const dayIndex = (d = new Date()) => Math.floor(d.getTime() / 86_400_000);
