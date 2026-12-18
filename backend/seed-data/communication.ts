/** Communication topics: what to say in real situations. Drafted for development; needs educator review (PRD section 11). */
import type { SeedLesson } from "./lessons";

type Q = SeedLesson["questions"][number];
const mcq = (prompt: string, options: string[], answer: string, explanation: string): Q => ({ type: "mcq", prompt, options, answer, explanation, difficulty: 1 });
const fill = (prompt: string, answer: string, explanation: string): Q => ({ type: "fill", prompt, answer, explanation, difficulty: 1 });

export const communicationLessons: SeedLesson[] = [
  {
    slug: "greetings-small-talk",
    title: "Greetings and small talk",
    level: "beginner",
    topic: "Communication",
    order: 20,
    explanation:
      "Start a conversation with a greeting, then ask one friendly question. Small talk is short and light: how are you, where are you from, what do you study.\n\nA good pattern: Greeting + name + question. Example: 'Hi, I'm Anu. How are you?'. Answer, then ask back: 'I'm fine, thank you. And you?'",
    examples: [
      { en: "Good morning! How are you?", note: "Use 'Good morning' before 12 noon" },
      { en: "I'm fine, thank you. And you?", note: "Always ask back" },
      { en: "Nice to meet you.", note: "Said when you meet someone for the first time" },
    ],
    kannadaHint: "ಭೇಟಿಯಾದಾಗ ಮೊದಲು ಶುಭಾಶಯ ಹೇಳಿ, ನಂತರ 'How are you?' ಎಂದು ಕೇಳಿ. ಉತ್ತರ ಹೇಳಿದ ಮೇಲೆ 'And you?' ಎಂದು ಮರಳಿ ಕೇಳಿ.",
    estimatedMinutes: 5,
    questions: [
      mcq("You meet your teacher at 9 a.m. What do you say?", ["Good night", "Good morning", "Good evening"], "Good morning", "Morning greeting is used before noon."),
      mcq("Someone says 'How are you?'. Which is the best reply?", ["I am a student.", "I'm fine, thank you. And you?", "Yes, please."], "I'm fine, thank you. And you?", "Answer the question and ask back to keep the conversation going."),
      fill("Nice to ___ you. (meet / know)", "meet", "We say 'Nice to meet you' when we meet someone for the first time."),
      mcq("Which question is good small talk with a new classmate?", ["How much money do you have?", "Where are you from?", "Why are you fat?"], "Where are you from?", "Keep small talk friendly and not personal."),
      fill("Good ___! (said when you leave at night)", "night", "'Good night' is used when saying goodbye late in the evening or before sleep."),
    ],
  },
  {
    slug: "polite-requests",
    title: "Polite requests: can, could, may",
    level: "beginner",
    topic: "Communication",
    order: 21,
    explanation:
      "To ask for something politely, use 'Can I...?', 'Could I...?' or 'May I...?'. Add 'please'. 'Could' and 'May' sound more polite than 'Can'.\n\nTo ask someone to do something: 'Could you help me, please?'. Say 'Thank you' after.",
    examples: [
      { en: "May I come in, please?", note: "Polite, good for a teacher or an office" },
      { en: "Could you repeat that, please?", note: "When you did not understand" },
      { en: "Can I borrow your pen?", note: "Fine with friends" },
    ],
    kannadaHint: "ಯಾರಿಂದಲಾದರೂ ಏನಾದರೂ ಕೇಳುವಾಗ 'Could you...' ಅಥವಾ 'May I...' ಬಳಸಿ ಮತ್ತು 'please' ಸೇರಿಸಿ. ಇದು ಹೆಚ್ಚು ವಿನಯವಾಗಿ ಕೇಳಿಸುತ್ತದೆ.",
    estimatedMinutes: 5,
    questions: [
      mcq("You want to enter the staff room. The most polite sentence is:", ["Let me in.", "May I come in, please?", "Open the door."], "May I come in, please?", "'May I ... please?' is very polite."),
      fill("___ you repeat that, please? (Could / Did)", "Could", "'Could you ...?' politely asks someone to do something."),
      mcq("You did not hear the teacher. You say:", ["What?", "Say again.", "Sorry, could you repeat that, please?"], "Sorry, could you repeat that, please?", "Start with 'Sorry' and use 'could you'."),
      mcq("Which word makes a request more polite?", ["now", "please", "quickly"], "please", "'Please' softens a request."),
      fill("___ I borrow your book? (Can / Is)", "Can", "'Can I ...?' asks for permission to do something."),
    ],
  },
  {
    slug: "asking-for-help-directions",
    title: "Asking for help and directions",
    level: "elementary",
    topic: "Communication",
    order: 22,
    explanation:
      "When you need help, start with 'Excuse me' and then ask your question.\n\nDirections: 'Excuse me, where is the library?' / 'How do I get to the bus stand?'. Common answers: 'Go straight', 'Turn left', 'Turn right', 'It is next to the bank', 'It is opposite the school'. Finish with 'Thank you so much'.",
    examples: [
      { en: "Excuse me, where is the library?", note: "Start with 'Excuse me'" },
      { en: "Go straight and turn left.", note: "Directions" },
      { en: "It is next to the bank.", note: "Place words: next to, opposite, near" },
    ],
    kannadaHint: "ಯಾರನ್ನಾದರೂ ಕೇಳುವ ಮೊದಲು 'Excuse me' ಎಂದು ಹೇಳಿ. 'Go straight' = ನೇರವಾಗಿ ಹೋಗಿ, 'Turn left' = ಎಡಕ್ಕೆ ತಿರುಗಿ, 'Turn right' = ಬಲಕ್ಕೆ ತಿರುಗಿ.",
    estimatedMinutes: 6,
    questions: [
      mcq("You want to ask a stranger for help. First you say:", ["Hey you!", "Excuse me,", "Listen,"], "Excuse me,", "'Excuse me' politely gets attention."),
      fill("Go ___ and then turn left. (straight / straightly)", "straight", "'Straight' is used for going forward."),
      mcq("'The bank is opposite the school.' Where is the bank?", ["On the same side", "On the other side of the road", "Inside the school"], "On the other side of the road", "'Opposite' means facing, across from."),
      mcq("Which is a good question?", ["How I get bus stand?", "How do I get to the bus stand?", "Where bus stand you?"], "How do I get to the bus stand?", "Use 'How do I get to + place?'."),
      fill("Turn ___ at the signal. (opposite of left)", "right", "Right is the opposite direction of left."),
    ],
  },
  {
    slug: "phone-calls-messages",
    title: "Phone calls and messages",
    level: "elementary",
    topic: "Communication",
    order: 23,
    explanation:
      "On the phone you cannot see the person, so be clear and polite.\n\nAnswering: 'Hello, this is Anu speaking.' Asking: 'May I speak to Mr. Rao, please?' If you cannot hear: 'Sorry, could you speak a little louder?' Ending: 'Thank you for calling. Goodbye.'\n\nFor messages, keep it short and polite: 'Hi sir, I will be late by 10 minutes. Sorry for the trouble.'",
    examples: [
      { en: "Hello, this is Anu speaking.", note: "Introduce yourself" },
      { en: "May I speak to Mr. Rao, please?", note: "Ask for a person" },
      { en: "Sorry, could you speak a little louder?", note: "When the line is poor" },
    ],
    kannadaHint: "ಫೋನ್‌ನಲ್ಲಿ 'This is (ನಿಮ್ಮ ಹೆಸರು) speaking' ಎಂದು ಪರಿಚಯಿಸಿಕೊಳ್ಳಿ. ಸರಿಯಾಗಿ ಕೇಳಿಸದಿದ್ದರೆ 'Could you speak louder, please?' ಎಂದು ಕೇಳಿ.",
    estimatedMinutes: 6,
    questions: [
      mcq("You call your teacher. What do you say first?", ["Who are you?", "Hello sir, this is Anu from class 2.", "Tell me fast."], "Hello sir, this is Anu from class 2.", "Say who you are first."),
      fill("May I ___ to Mr. Rao, please? (speak / say)", "speak", "We 'speak to' a person on the phone."),
      mcq("The call is not clear. You say:", ["Speak properly!", "Sorry, could you speak a little louder?", "I can't hear, bye."], "Sorry, could you speak a little louder?", "Be polite even when the problem is the line."),
      mcq("Best short message to a teacher:", ["I come late.", "Hi sir, I will be late by 10 minutes. Sorry for the trouble.", "Late. Wait."], "Hi sir, I will be late by 10 minutes. Sorry for the trouble.", "Greeting, clear information and an apology."),
      fill("Thank you for ___. Goodbye. (calling / call)", "calling", "'Thank you for + -ing' is a polite closing."),
    ],
  },
  {
    slug: "agree-disagree",
    title: "Agreeing and disagreeing politely",
    level: "intermediate",
    topic: "Communication",
    order: 24,
    explanation:
      "In a discussion you can disagree without being rude.\n\nAgree: 'I agree with you.' / 'That's a good point.' Disagree politely: 'I see your point, but...' / 'I'm afraid I don't agree because...' Always give a reason. Avoid 'You are wrong.'",
    examples: [
      { en: "I agree with you. That's a good point.", note: "Agreeing" },
      { en: "I see your point, but I think online classes are tiring.", note: "Polite disagreement + reason" },
      { en: "I'm afraid I don't agree.", note: "Soft way to say no" },
    ],
    kannadaHint: "ಒಪ್ಪದಿದ್ದರೂ ಮರ್ಯಾದೆಯಿಂದ ಹೇಳಿ: 'I see your point, but...' ನಂತರ ನಿಮ್ಮ ಕಾರಣ ಹೇಳಿ. 'You are wrong' ಎಂದು ಹೇಳಬೇಡಿ.",
    estimatedMinutes: 6,
    questions: [
      mcq("Which sentence disagrees politely?", ["You are wrong.", "I see your point, but I think differently.", "That is stupid."], "I see your point, but I think differently.", "Acknowledge the other person, then give your view."),
      fill("I ___ with you. That is a good idea. (agree / agrees)", "agree", "With 'I' we use 'agree'."),
      mcq("After 'I'm afraid I don't agree', what should you add?", ["Nothing", "A reason", "A joke"], "A reason", "A reason makes your opinion useful."),
      mcq("'That's a good point.' means:", ["I disagree", "I think what you said is right or useful", "I did not understand"], "I think what you said is right or useful", "It is a way to show agreement."),
      fill("I see your ___, but I have another view. (point / pointing)", "point", "'I see your point, but...' is a common phrase."),
    ],
  },
  {
    slug: "giving-opinions",
    title: "Giving your opinion clearly",
    level: "intermediate",
    topic: "Communication",
    order: 25,
    explanation:
      "Use a simple structure: Opinion + Reason + Example.\n\n'In my opinion, students should read daily, because it improves vocabulary. For example, reading news helps me learn new words.' Useful starters: 'I think...', 'In my opinion...', 'I believe...'. Connectors: because, for example, also, however.",
    examples: [
      { en: "In my opinion, mobile phones can help in class.", note: "Opinion" },
      { en: "...because we can look up words quickly.", note: "Reason" },
      { en: "For example, I used a dictionary app yesterday.", note: "Example" },
    ],
    kannadaHint: "ಅಭಿಪ್ರಾಯ ಹೇಳುವಾಗ: ಅಭಿಪ್ರಾಯ + ಕಾರಣ (because) + ಉದಾಹರಣೆ (for example). ಇದನ್ನು ಅನುಸರಿಸಿದರೆ ನಿಮ್ಮ ಮಾತು ಸ್ಪಷ್ಟವಾಗುತ್ತದೆ.",
    estimatedMinutes: 6,
    questions: [
      mcq("Which is a complete, clear opinion?", ["Phones.", "I think phones are useful because we can learn anywhere.", "Phones are phones."], "I think phones are useful because we can learn anywhere.", "It has an opinion and a reason."),
      fill("I think exercise is important ___ it keeps us healthy. (because / so)", "because", "'Because' introduces the reason."),
      mcq("Which phrase introduces an example?", ["For example", "However", "Also"], "For example", "'For example' gives a specific case."),
      mcq("Which starter shows it is your own view?", ["Everyone knows", "In my opinion", "It is a fact"], "In my opinion", "It marks the statement as your view."),
      fill("In my ___, reading is a good habit. (opinion / opinions)", "opinion", "'In my opinion' is a fixed phrase."),
    ],
  },
  {
    slug: "interview-answers",
    title: "Interview answers: tell me about yourself",
    level: "advanced",
    topic: "Communication",
    order: 26,
    explanation:
      "A strong self-introduction is 4 short parts: who you are, what you studied, your strengths or skills, and your goal.\n\n'My name is Anu. I am a final-year B.Sc. student at a college in Mysuru. I am good at teamwork and quick learning. I would like to start my career as a software trainee.' Speak slowly, keep it under one minute, and do not memorise word for word.",
    examples: [
      { en: "I am a final-year B.Sc. student at a college in Mysuru.", note: "Who you are and what you study" },
      { en: "My strengths are teamwork and quick learning.", note: "Strengths" },
      { en: "I would like to start my career as a software trainee.", note: "Goal" },
    ],
    kannadaHint: "ಸಂದರ್ಶನದಲ್ಲಿ 4 ಭಾಗ: ನೀವು ಯಾರು, ಏನು ಓದಿದ್ದೀರಿ, ನಿಮ್ಮ ಸಾಮರ್ಥ್ಯ, ನಿಮ್ಮ ಗುರಿ. ನಿಧಾನವಾಗಿ, ಒಂದು ನಿಮಿಷದೊಳಗೆ ಹೇಳಿ.",
    estimatedMinutes: 7,
    questions: [
      mcq("Which opening is best for 'Tell me about yourself'?", ["I don't know what to say.", "My name is Anu. I am a final-year B.Sc. student.", "Please ask me something else."], "My name is Anu. I am a final-year B.Sc. student.", "Start with your name and what you study."),
      mcq("Which is a strength statement?", ["I am always late.", "I am good at teamwork.", "I have no skills."], "I am good at teamwork.", "A strength is something positive and true about you."),
      fill("I would ___ to start my career as a trainee. (like / likes)", "like", "'I would like to' states a wish politely."),
      mcq("How long should the answer be?", ["10 minutes", "About one minute", "One word"], "About one minute", "Short and clear is best."),
      fill("I am ___ at learning new things quickly. (good / well)", "good", "'Good at + noun/-ing' describes a skill."),
    ],
  },
];

/** Extra role-play scenarios for the Speak page (same shape as seed-data/lessons.ts scenarios). */
export const communicationScenarios = [
  ["asking-directions", "Asking for directions", "beginner", "Ask a stranger how to reach a place.", "a helpful local person on the street who gives short directions", "Hello! You look lost. Can I help you? Where do you want to go?"],
  ["canteen-order", "Ordering at the canteen", "beginner", "Order food and ask the price politely.", "a friendly canteen worker taking an order", "Welcome! What would you like to eat today?"],
  ["phone-teacher", "Calling your teacher", "elementary", "Call a teacher to ask about an assignment.", "a teacher answering a phone call from a student", "Hello, this is Mr. Rao speaking. Who is calling, please?"],
  ["new-friend", "Making a new friend", "beginner", "Start a conversation with a new classmate.", "a new classmate who is a little shy but friendly", "Hi... I'm new here. Is this seat free?"],
  ["disagree-politely", "Disagreeing politely", "intermediate", "Give a different opinion without being rude.", "a discussion partner who strongly believes homework should be banned", "I think homework should be completely banned. Do you agree?"],
  ["restaurant", "At a restaurant", "elementary", "Order a meal, ask about the menu and ask for the bill.", "a polite waiter at a restaurant who asks one question at a time", "Good evening! Welcome. Table for how many people?"],
  ["travel-ticket", "Travel: buying a ticket", "elementary", "Buy a bus or train ticket and ask about timing.", "a ticket counter clerk at a busy railway or bus station", "Next, please! Where would you like to travel today?"],
  ["shopping-bargain", "Shopping and bargaining", "beginner", "Ask the price, ask for a discount and decide.", "a friendly shopkeeper selling clothes who is open to a small discount", "Welcome, welcome! Looking for something special today?"],
  ["doctor-visit", "Visiting a doctor", "intermediate", "Describe how you feel and understand simple advice.", "a calm doctor at a clinic who asks about symptoms one question at a time", "Hello, please sit down. What seems to be the problem today?"],
  ["social-party", "Meeting people at a party", "intermediate", "Introduce yourself and keep small talk going.", "a friendly guest at a social gathering who enjoys chatting", "Hi there! I don't think we've met. I'm Priya. How do you know the host?"],
  ["help-request", "Asking a senior for help", "elementary", "Ask a senior student for study help.", "a kind senior student who has time to help", "Hi! You wanted to ask me something? How can I help?"],
].map(([slug, title, level, description, persona, opening]) => ({ slug, title, level, description, persona, opening }));

/** Mock-interview role-plays for the Interview page (category "interview"). The interviewer asks ONE question at a time and follows up on the answer. */
export const interviewScenarios = [
  ["interview-hr-fresher", "HR interview for freshers", "elementary", "A friendly HR round: introduction, strengths, goals.", "an HR interviewer at a company hiring fresh graduates. Ask ONE question at a time, wait for the answer, then ask a natural follow-up or the next common HR question (strengths, weakness, why this company, goals). Be polite and professional. Do not give long speeches.", "Good morning, please have a seat. Thank you for coming. Let's begin: could you tell me a little about yourself?"],
  ["interview-behavioural", "Behavioural interview (STAR)", "intermediate", "Describe real situations using Situation, Task, Action, Result.", "an interviewer who asks behavioural questions (teamwork, challenge, mistake, leadership). Ask ONE question at a time and ask one short follow-up if the learner skips the Action or Result.", "Hello! I would like to hear about your experience. Can you tell me about a time you worked in a team and what your role was?"],
  ["interview-project-viva", "Project viva / technical fresher", "intermediate", "Explain your final-year project clearly.", "a technical interviewer or viva examiner for a college project. Ask ONE question at a time about the learner's project: problem, their role, tools, result, what they would improve. Keep questions simple and fair.", "Good morning. Please tell me about your final-year project. What problem does it solve?"],
  ["interview-campus-placement", "Campus placement round", "beginner", "Simple, common questions asked in campus drives.", "a campus placement recruiter. Ask ONE simple question at a time: name, college, course, hobbies, strengths, willingness to relocate. Encourage the learner and keep the language easy.", "Hi, welcome to the placement drive! May I know your name and which college you are from?"],
  ["interview-group-discussion", "Group discussion opener", "intermediate", "Share your view, agree or disagree politely, and summarise.", "a group-discussion moderator who gives a topic and invites the learner to speak, then asks them to respond to a different view. Ask ONE question at a time.", "Today's topic: 'Social media does more good than harm for students.' Please share your opening view in a few sentences."],
].map(([slug, title, level, description, persona, opening]) => ({ slug, title, level, description, persona, opening, category: "interview" }));
