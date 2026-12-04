/** Starter curriculum. Drafted for development; PRD §11 requires review by an English educator before launch. */
type Q = { type: "mcq" | "fill"; prompt: string; options?: string[]; answer: string; explanation: string; difficulty?: 1 | 2 | 3 };
export type SeedLesson = {
  slug: string;
  title: string;
  level: "beginner" | "elementary" | "intermediate" | "advanced";
  topic: string;
  order: number;
  explanation: string;
  examples: { en: string; note: string }[];
  kannadaHint: string;
  estimatedMinutes: number;
  questions: Q[];
};

const mcq = (prompt: string, options: string[], answer: string, explanation: string, difficulty: 1 | 2 | 3 = 1): Q => ({ type: "mcq", prompt, options, answer, explanation, difficulty });
const fill = (prompt: string, answer: string, explanation: string, difficulty: 1 | 2 | 3 = 1): Q => ({ type: "fill", prompt, answer, explanation, difficulty });

export const lessons: SeedLesson[] = [
  {
    slug: "be-verbs",
    title: "am, is, are",
    level: "beginner",
    topic: "Be verbs",
    order: 1,
    explanation:
      "Use am, is and are to say who or what someone is, or how they are.\n\nI → am. He, she, it (one person or thing) → is. You, we, they (and more than one person) → are.",
    examples: [
      { en: "I am a student.", note: "I → am" },
      { en: "She is happy.", note: "she → is" },
      { en: "They are friends.", note: "they → are" },
    ],
    kannadaHint: "'ನಾನು ... ಆಗಿದ್ದೇನೆ' ಎಂಬ ಅರ್ಥಕ್ಕೆ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ am/is/are ಬೇಕು. I → am, he/she/it → is, you/we/they → are.",
    estimatedMinutes: 5,
    questions: [
      mcq("I ___ a college student.", ["am", "is", "are"], "am", "With 'I' we always use 'am'."),
      mcq("She ___ my friend.", ["am", "is", "are"], "is", "'She' is one person, so we use 'is'."),
      mcq("We ___ in class now.", ["am", "is", "are"], "are", "'We' is more than one person, so we use 'are'."),
      fill("My parents ___ at home. (am / is / are)", "are", "'My parents' means more than one person, so use 'are'.", 2),
      fill("It ___ a good book. (am / is / are)", "is", "'It' is one thing, so use 'is'."),
      fill("You ___ very kind. (am / is / are)", "are", "'You' always takes 'are'.", 2),
    ],
  },
  {
    slug: "simple-present",
    title: "Simple present: daily habits",
    level: "beginner",
    topic: "Simple present",
    order: 2,
    explanation:
      "Use the simple present for habits, routines and facts.\n\nWith he, she and it, add -s (or -es) to the verb: she plays, he watches. With I, you, we and they, use the base verb: I play.\n\nFor questions and negatives use do / does: Do you play? She does not (doesn't) play.",
    examples: [
      { en: "I walk to college every day.", note: "I → walk" },
      { en: "He plays cricket on Sundays.", note: "he → plays (+s)" },
      { en: "She doesn't eat meat.", note: "does not + base verb" },
    ],
    kannadaHint: "ಪ್ರತಿದಿನ ಮಾಡುವ ಕೆಲಸಕ್ಕೆ simple present ಬಳಸಿ. he/she/it ಜೊತೆ ಕ್ರಿಯಾಪದಕ್ಕೆ -s ಅಥವಾ -es ಸೇರಿಸಿ.",
    estimatedMinutes: 6,
    questions: [
      mcq("She ___ to college by bus.", ["go", "goes", "going"], "goes", "'She' needs -es with 'go': goes."),
      mcq("They ___ cricket every evening.", ["play", "plays", "playing"], "play", "'They' uses the base verb: play."),
      mcq("My brother ___ tea in the morning.", ["drink", "drinks", "drinking"], "drinks", "'My brother' = he, so add -s: drinks."),
      fill("I ___ English every day. (study)", "study", "'I' uses the base verb."),
      fill("He ___ TV at night. (watch)", "watches", "'watch' ends in -ch, so add -es: watches.", 2),
      mcq("She ___ not like coffee.", ["do", "does", "is"], "does", "Use 'does not' with he/she/it.", 2),
    ],
  },
  {
    slug: "articles",
    title: "a, an, the",
    level: "beginner",
    topic: "Articles",
    order: 3,
    explanation:
      "Use 'a' before a consonant sound and 'an' before a vowel sound, when you mean any one thing: a book, an apple.\n\nUse 'the' when the listener knows which one: the book on the table.\n\nDo not use an article with plural general things: I like books.",
    examples: [
      { en: "I have a pen.", note: "any one pen" },
      { en: "She is an engineer.", note: "'engineer' starts with a vowel sound" },
      { en: "Please close the door.", note: "a specific door" },
    ],
    kannadaHint: "ಕನ್ನಡದಲ್ಲಿ a/an/the ಇಲ್ಲ. 'ಒಂದು' ಎಂಬ ಅರ್ಥಕ್ಕೆ a/an, ನಿರ್ದಿಷ್ಟವಾದುದಕ್ಕೆ the. ಸ್ವರ ಶಬ್ದದ ಮೊದಲು an ಬಳಸಿ.",
    estimatedMinutes: 6,
    questions: [
      mcq("I eat ___ apple every day.", ["a", "an", "the"], "an", "'apple' starts with a vowel sound, so use 'an'."),
      mcq("He is ___ teacher.", ["a", "an", "the"], "a", "'teacher' starts with a consonant sound, so use 'a'."),
      mcq("She is ___ honest girl.", ["a", "an", "the"], "an", "'honest' starts with a vowel SOUND (the h is silent), so use 'an'.", 3),
      fill("Open ___ window, please. (the / a)", "the", "Both people know which window, so use 'the'."),
      mcq("My sister is ___ university student.", ["a", "an", "the"], "a", "'university' starts with the consonant sound 'yoo', so use 'a'.", 3),
      fill("I saw ___ elephant at the zoo. (a / an)", "an", "'elephant' starts with a vowel sound.", 1),
    ],
  },
  {
    slug: "pronouns",
    title: "Subject and object pronouns",
    level: "beginner",
    topic: "Pronouns",
    order: 4,
    explanation:
      "Subject pronouns do the action: I, you, he, she, it, we, they.\n\nObject pronouns receive the action: me, you, him, her, it, us, them.\n\nPossessive words show ownership: my, your, his, her, its, our, their.",
    examples: [
      { en: "She helps me.", note: "she = subject, me = object" },
      { en: "We called them yesterday.", note: "them = object" },
      { en: "This is their house.", note: "their = possessive" },
    ],
    kannadaHint: "ನಾನು → I, ನನಗೆ/ನನ್ನನ್ನು → me, ಅವನು → he, ಅವಳು → she, ಅವರು → they, ಅವರನ್ನು → them.",
    estimatedMinutes: 5,
    questions: [
      mcq("___ am late today.", ["I", "Me", "My"], "I", "'I' is the subject pronoun."),
      mcq("The teacher helps ___.", ["we", "us", "our"], "us", "After a verb we use the object pronoun 'us'."),
      mcq("Ravi and Anu are here. ___ are my friends.", ["They", "Them", "Their"], "They", "'They' replaces 'Ravi and Anu' as the subject."),
      fill("This is Meena. I know ___ well. (she / her)", "her", "'her' is the object after 'know'."),
      fill("That is ___ book. (I / my)", "my", "'my' shows ownership."),
      mcq("Please give ___ the notes.", ["I", "me", "my"], "me", "'give me' uses the object pronoun.", 2),
    ],
  },
  {
    slug: "plural-nouns",
    title: "Singular and plural nouns",
    level: "beginner",
    topic: "Nouns",
    order: 5,
    explanation:
      "Most nouns add -s for plural: book → books.\n\nAdd -es after -s, -x, -ch, -sh: bus → buses, box → boxes.\n\nWords ending in consonant + y change to -ies: city → cities.\n\nSome nouns are irregular: man → men, child → children, person → people.",
    examples: [
      { en: "two books", note: "+s" },
      { en: "three boxes", note: "+es" },
      { en: "many children", note: "irregular" },
    ],
    kannadaHint: "ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಇದ್ದರೆ ನಾಮಪದಕ್ಕೆ -s ಅಥವಾ -es ಸೇರಿಸಿ. child → children, man → men ಇವು ವಿಶೇಷ ರೂಪಗಳು.",
    estimatedMinutes: 5,
    questions: [
      mcq("one bus, two ___", ["buss", "buses", "bus"], "buses", "Words ending in -s take -es."),
      mcq("one child, three ___", ["childs", "childrens", "children"], "children", "'child' has an irregular plural: children."),
      fill("one city, two ___ (city)", "cities", "Consonant + y → -ies."),
      fill("one box, five ___ (box)", "boxes", "Words ending in -x take -es."),
      mcq("There are many ___ in the hall.", ["person", "persons", "people"], "people", "'people' is the usual plural of 'person'.", 2),
    ],
  },
  {
    slug: "simple-past",
    title: "Simple past: what happened",
    level: "elementary",
    topic: "Simple past",
    order: 6,
    explanation:
      "Use the simple past for finished actions in the past (yesterday, last week, in 2020).\n\nRegular verbs add -ed: walk → walked. Irregular verbs change: go → went, eat → ate, see → saw.\n\nFor questions and negatives use did + base verb: Did you go? I did not (didn't) go.",
    examples: [
      { en: "Yesterday, I went to college.", note: "go → went" },
      { en: "She watched a movie last night.", note: "+ed" },
      { en: "Did you finish the work?", note: "did + base verb" },
    ],
    kannadaHint: "ಹಿಂದೆ ನಡೆದು ಮುಗಿದ ಕೆಲಸಕ್ಕೆ past form ಬಳಸಿ (ನಿನ್ನೆ = yesterday). 'Yesterday I go' ತಪ್ಪು; 'Yesterday I went' ಸರಿ.",
    estimatedMinutes: 7,
    questions: [
      mcq("Yesterday, I ___ to the market.", ["go", "went", "gone"], "went", "'Yesterday' shows the past; the past of 'go' is 'went'."),
      mcq("She ___ a letter last week.", ["write", "wrote", "written"], "wrote", "Irregular: write → wrote."),
      fill("They ___ cricket last Sunday. (play)", "played", "Regular verb: add -ed."),
      mcq("Did you ___ the exam?", ["pass", "passed", "passing"], "pass", "After 'did' use the base verb.", 2),
      fill("I ___ not see him yesterday. (do)", "did", "Negative past: did not + base verb.", 2),
      fill("We ___ dinner at eight. (eat)", "ate", "Irregular: eat → ate.", 2),
    ],
  },
  {
    slug: "prepositions-in-on-at",
    title: "in, on, at (time and place)",
    level: "elementary",
    topic: "Prepositions",
    order: 7,
    explanation:
      "Time: at + clock time (at 5 pm); on + day or date (on Monday, on 5 May); in + month, year, season, part of day (in June, in 2025, in the morning).\n\nPlace: at + a point (at the bus stop); on + a surface (on the table); in + inside (in the room, in Bengaluru).",
    examples: [
      { en: "The class starts at 9 am.", note: "clock time → at" },
      { en: "My exam is on Friday.", note: "day → on" },
      { en: "He was born in 2005.", note: "year → in" },
    ],
    kannadaHint: "at = ನಿರ್ದಿಷ್ಟ ಸಮಯ/ಸ್ಥಳ, on = ದಿನ/ದಿನಾಂಕ/ಮೇಲ್ಮೈ, in = ತಿಂಗಳು/ವರ್ಷ/ಒಳಗೆ.",
    estimatedMinutes: 6,
    questions: [
      mcq("The meeting is ___ 10 o'clock.", ["at", "on", "in"], "at", "Clock times use 'at'."),
      mcq("I have a test ___ Monday.", ["at", "on", "in"], "on", "Days use 'on'."),
      mcq("My birthday is ___ August.", ["at", "on", "in"], "in", "Months use 'in'."),
      fill("The keys are ___ the table. (in / on / at)", "on", "A surface uses 'on'."),
      fill("She lives ___ Mysuru. (in / on / at)", "in", "Cities use 'in'."),
      mcq("We study ___ the morning.", ["at", "on", "in"], "in", "Parts of the day use 'in' (but 'at night').", 2),
    ],
  },
  {
    slug: "making-questions",
    title: "Making questions",
    level: "elementary",
    topic: "Question formation",
    order: 8,
    explanation:
      "For yes/no questions, put do, does or did before the subject: Do you like tea? Does she work here? Did they come?\n\nFor information questions, add a question word first: What do you study? Where does he live?\n\nWith be verbs, swap the order: You are ready → Are you ready?",
    examples: [
      { en: "Do you speak Kannada?", note: "do + subject + verb" },
      { en: "Where does she work?", note: "question word + does" },
      { en: "Are you ready?", note: "be verb comes first" },
    ],
    kannadaHint: "ಪ್ರಶ್ನೆ ಕೇಳುವಾಗ do/does/did ವಾಕ್ಯದ ಆರಂಭದಲ್ಲಿ ಬರುತ್ತದೆ; ನಂತರ ಕ್ರಿಯಾಪದ ಮೂಲ ರೂಪದಲ್ಲಿರುತ್ತದೆ.",
    estimatedMinutes: 6,
    questions: [
      mcq("___ you like music?", ["Do", "Does", "Are"], "Do", "'you' takes 'do'."),
      mcq("___ she live near college?", ["Do", "Does", "Is"], "Does", "'she' takes 'does'."),
      mcq("Where ___ he study?", ["do", "does", "is"], "does", "'he' takes 'does'; the verb stays 'study'."),
      fill("___ they come yesterday? (do / did)", "did", "'yesterday' shows the past, so use 'did'.", 2),
      mcq("Which question is correct?", ["Does she goes there?", "Does she go there?", "Do she go there?"], "Does she go there?", "After 'does', the verb stays in the base form: go.", 2),
    ],
  },
];

export const scenarios = [
  ["self-introduction", "Introduce yourself", "beginner", "Practise a short self-introduction.", "a friendly student at an orientation event who wants to know the learner", "Hi! I'm glad to meet you. Could you tell me your name and where you are from?"],
  ["classroom", "In the classroom", "beginner", "Talk with a classmate about your classes.", "a classmate chatting after a lecture", "Hi! How was today's class? Which subject do you like the most?"],
  ["asking-doubts", "Asking a doubt", "beginner", "Politely ask a teacher to explain something again.", "a patient teacher who is ready to answer questions", "Good morning! Do you have any doubts about today's lesson?"],
  ["group-discussion", "Group discussion", "intermediate", "Share and defend an opinion politely.", "a group-discussion participant who respectfully disagrees sometimes", "Let's discuss: should students use mobile phones in class? What do you think?"],
  ["seminar", "Seminar question", "intermediate", "Ask and answer questions at a seminar.", "a seminar host who asks one follow-up question at a time", "Thank you for coming. What topic will you present today, and why did you choose it?"],
  ["presentation", "Short presentation", "intermediate", "Introduce your presentation topic clearly.", "a faculty member listening to a presentation opening", "Please begin. Tell us the topic of your presentation and what the audience will learn."],
  ["viva", "Viva voce", "intermediate", "Answer an examiner about your project.", "a calm examiner asking one question at a time about the learner's project", "Good afternoon. Please explain your project in two or three sentences."],
  ["internship", "Internship conversation", "intermediate", "Talk to a mentor on your first day.", "a friendly mentor at a company welcoming an intern", "Welcome to the team! What would you like to learn during your internship?"],
  ["placement-interview", "Placement interview (HR)", "advanced", "Practise common HR interview answers.", "a professional but kind HR interviewer who asks one question at a time", "Thank you for joining. Please tell me about yourself and your strengths."],
  ["daily-conversation", "Daily conversation", "beginner", "Chat about your day.", "a friendly neighbour making small talk", "Hello! How is your day going? What did you do this morning?"],
].map(([slug, title, level, description, persona, opening]) => ({ slug, title, level, description, persona, opening }));

export const words = [
  ["happy", "feeling pleasure", "ಸಂತೋಷ", "I am happy today.", "beginner"],
  ["friend", "a person you like and trust", "ಸ್ನೇಹಿತ", "She is my best friend.", "beginner"],
  ["teacher", "a person who teaches", "ಶಿಕ್ಷಕ", "Our teacher explains well.", "beginner"],
  ["book", "pages with words, to read", "ಪುಸ್ತಕ", "I read a book every week.", "beginner"],
  ["water", "clear liquid we drink", "ನೀರು", "Please drink more water.", "beginner"],
  ["family", "parents, children and relatives", "ಕುಟುಂಬ", "My family lives in Mysuru.", "beginner"],
  ["morning", "early part of the day", "ಬೆಳಿಗ್ಗೆ", "I study in the morning.", "beginner"],
  ["market", "a place to buy things", "ಮಾರುಕಟ್ಟೆ", "We go to the market on Sunday.", "beginner"],
  ["help", "to make something easier for someone", "ಸಹಾಯ", "Can you help me, please?", "beginner"],
  ["learn", "to get knowledge or skill", "ಕಲಿ", "I learn English every day.", "beginner"],
  ["important", "of great value or need", "ಮುಖ್ಯ", "Sleep is important for students.", "elementary"],
  ["difficult", "not easy", "ಕಷ್ಟ", "This question is difficult.", "elementary"],
  ["usually", "most of the time", "ಸಾಮಾನ್ಯವಾಗಿ", "I usually wake up at six.", "elementary"],
  ["suggest", "to offer an idea", "ಸಲಹೆ ನೀಡು", "I suggest we start now.", "elementary"],
  ["improve", "to become better", "ಸುಧಾರಿಸು", "I want to improve my speaking.", "elementary"],
  ["explain", "to make something clear", "ವಿವರಿಸು", "Please explain this word.", "elementary"],
  ["confident", "sure about yourself", "ಆತ್ಮವಿಶ್ವಾಸ ಹೊಂದಿದ", "She feels confident in interviews.", "elementary"],
  ["opportunity", "a chance to do something good", "ಅವಕಾಶ", "This internship is a great opportunity.", "intermediate"],
  ["experience", "knowledge from doing something", "ಅನುಭವ", "I have experience in teamwork.", "intermediate"],
  ["responsible", "able to be trusted with duties", "ಜವಾಬ್ದಾರಿಯುತ", "He is a responsible student.", "intermediate"],
  ["communicate", "to share information or ideas", "ಸಂವಹನ ಮಾಡು", "We communicate by email.", "intermediate"],
  ["achieve", "to succeed in reaching a goal", "ಸಾಧಿಸು", "She worked hard to achieve her goal.", "intermediate"],
  ["deadline", "the last time to finish something", "ಗಡುವು", "The deadline is Friday.", "intermediate"],
  ["collaborate", "to work together", "ಸಹಕರಿಸು", "We collaborate on the project.", "advanced"],
  ["efficient", "doing work well without waste", "ದಕ್ಷ", "She is an efficient team leader.", "advanced"],
  ["adapt", "to change to fit a new situation", "ಹೊಂದಿಕೊಳ್ಳು", "Students must adapt to new places.", "advanced"],
].map(([word, meaning, kannada, example, level]) => ({ word, meaning, kannada, example, level }));

export const pronTargets = [
  ["Good morning, everyone.", "beginner", "Stress 'MOR' in morning."],
  ["My name is Anu.", "beginner", "Say each word clearly, stress 'name'."],
  ["I study in the morning.", "beginner", "Stress 'STU' in study."],
  ["I went to the market yesterday.", "elementary", "'yesterday' has three parts: YES-ter-day."],
  ["Could you explain it again, please?", "elementary", "Stress 'plain' in explain."],
  ["I would like to improve my communication skills.", "intermediate", "Stress 'PROVE' in improve and 'NI' in communication."],
  ["I have experience working in a team.", "intermediate", "Stress 'PE' in experience."],
  ["I am a responsible and efficient person.", "advanced", "Stress 'SPON' in responsible and 'FI' in efficient."],
].map(([text, level, tip]) => ({ text, level, tip }));
