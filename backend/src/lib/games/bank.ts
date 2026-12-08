import type { LEVELS } from "../models/user";

/**
 * Static game banks: every game is playable without the language model.
 * Error Detective focuses on common Indian-English errors plus everyday grammar slips.
 */
export type Level = (typeof LEVELS)[number];

export interface ErrorItem {
  id: string;
  level: Level;
  sentence: string;
  /** the wrong word(s), exactly as they appear in `sentence` (ignoring trailing punctuation) */
  wrong: string;
  /** replacement; "" means "remove it" */
  fix: string;
  /** answer choices shown after the wrong word is found (must include `fix`) */
  options: string[];
  why: string;
}

export interface OrderItem {
  id: string;
  level: Level;
  sentence: string;
  hint: string;
  /** other word orders that are also correct */
  alt?: string[];
}

const e = (id: string, level: Level, sentence: string, wrong: string, fix: string, options: string[], why: string): ErrorItem => ({ id, level, sentence, wrong, fix, options, why });

export const ERROR_BANK: ErrorItem[] = [
  // beginner
  e("e01", "beginner", "I am having two brothers.", "am having", "have", ["have", "has", "am have"], "“Have” meaning own is a state verb, so we don’t use the -ing form: I have two brothers."),
  e("e02", "beginner", "She don't like coffee.", "don't", "doesn't", ["doesn't", "didn't", "not"], "With he / she / it, use “doesn’t”."),
  e("e03", "beginner", "My cousin brother lives in Mysuru.", "brother", "", ["", "brothers", "sister"], "“Cousin” already means your aunt’s or uncle’s child. Just say “my cousin”."),
  e("e04", "beginner", "He go to college by bus.", "go", "goes", ["goes", "going", "gone"], "He / she / it takes -s in the present simple: he goes."),
  e("e05", "beginner", "Yesterday I go to the market.", "go", "went", ["went", "gone", "going"], "“Yesterday” is past time, so use the past form: went."),
  e("e06", "beginner", "There is many students in the class.", "is", "are", ["are", "was", "be"], "“Many students” is plural, so use “there are”."),
  e("e07", "beginner", "I am agree with you.", "am agree", "agree", ["agree", "am agreeing", "agreed with"], "“Agree” is already a verb. Say “I agree”, not “I am agree”."),
  e("e08", "beginner", "She is more taller than me.", "more taller", "taller", ["taller", "tallest", "most tall"], "“Taller” already means “more tall”. Don’t use both."),
  e("e09", "beginner", "I didn't went to class today.", "went", "go", ["go", "gone", "going"], "After did / didn’t, use the base verb: didn’t go."),
  e("e10", "beginner", "Where you are going?", "you are", "are you", ["are you", "you is", "is you"], "In a question, the helping verb comes before the subject: Where are you going?"),
  // elementary
  e("e11", "elementary", "Myself Ravi from Hassan.", "Myself", "I am", ["I am", "Me", "Mine"], "“Myself” cannot start a sentence as the subject. Say “I am Ravi” or “My name is Ravi”."),
  e("e12", "elementary", "Let us discuss about the project.", "about", "", ["", "on", "regarding"], "“Discuss” already means “talk about”. Say “discuss the project”."),
  e("e13", "elementary", "Please revert back by Friday.", "revert back", "reply", ["reply", "revert again", "return back"], "“Revert” means go back to an old state. For an answer, say “reply”."),
  e("e14", "elementary", "I passed out of college in 2024.", "passed out of", "graduated from", ["graduated from", "passed off", "passed away from"], "In most English, “pass out” means to faint. Say “graduated from”."),
  e("e15", "elementary", "He is senior than me.", "than", "to", ["to", "from", "of"], "Senior and junior are followed by “to”: senior to me."),
  e("e16", "elementary", "I will return back the book tomorrow.", "back", "", ["", "again", "it"], "“Return” already means give back. “Return back” repeats the idea."),
  e("e17", "elementary", "What is your good name?", "good", "", ["", "full", "nice"], "“Good name” is a translation. In English, just ask “What is your name?”"),
  e("e18", "elementary", "She is having a car.", "is having", "has", ["has", "have", "is had"], "For owning something, use “has”, not “is having”."),
  e("e19", "elementary", "I am knowing the answer.", "am knowing", "know", ["know", "knows", "am know"], "“Know” is a state verb, so we don’t use -ing: I know."),
  e("e20", "elementary", "One of my friend is a doctor.", "friend", "friends", ["friends", "friend's", "friendship"], "“One of” is followed by a plural noun: one of my friends."),
  // intermediate
  e("e21", "intermediate", "I have completed my degree in 2023.", "have completed", "completed", ["completed", "had completed", "was completing"], "With a finished time like “in 2023”, use the simple past."),
  e("e22", "intermediate", "He is working here since 2020.", "is working", "has been working", ["has been working", "was working", "works"], "“Since 2020” connects past to now, so use the present perfect continuous."),
  e("e23", "intermediate", "Kindly do the needful.", "do the needful", "help with this", ["help with this", "do needful", "make the needful"], "“Do the needful” is old-fashioned. Say exactly what you need."),
  e("e24", "intermediate", "I am interested to join your team.", "to join", "in joining", ["in joining", "for joining", "on joining"], "“Interested” is followed by “in” + -ing: interested in joining."),
  e("e25", "intermediate", "Our professor gave us many homeworks.", "many homeworks", "a lot of homework", ["a lot of homework", "many homework", "much homeworks"], "“Homework” is uncountable: no -s, and use “a lot of”, not “many”."),
  e("e26", "intermediate", "I prefer tea than coffee.", "than", "to", ["to", "over than", "from"], "“Prefer” is followed by “to”: I prefer tea to coffee."),
  e("e27", "intermediate", "The informations are on the notice board.", "informations are", "information is", ["information is", "information are", "informations is"], "“Information” is uncountable: no -s, and it takes a singular verb."),
  e("e28", "intermediate", "He said that he will come tomorrow.", "will", "would", ["would", "shall", "is going"], "In reported speech after “said”, “will” usually becomes “would”."),
  e("e29", "intermediate", "Despite of the rain, we went out.", "of", "", ["", "for", "from"], "“Despite” has no “of”. Say “despite the rain” or “in spite of the rain”."),
  e("e30", "intermediate", "My father is a doctor, isn't it?", "isn't it", "isn't he", ["isn't he", "is it", "doesn't he"], "The question tag matches the subject: my father → he. So: isn’t he?"),
  // advanced
  e("e31", "advanced", "Being a rainy day, the match was cancelled.", "Being", "As it was", ["As it was", "Been", "Having"], "The match was not “a rainy day”. Give the first part its own subject: As it was a rainy day…"),
  e("e32", "advanced", "I look forward to hear from you.", "hear", "hearing", ["hearing", "heard", "be hearing"], "In “look forward to”, “to” is a preposition, so it takes -ing: hearing."),
  e("e33", "advanced", "The reason is because the bus was late.", "because", "that", ["that", "why", "since"], "“The reason is because” says the same thing twice. Use “the reason is that”."),
  e("e34", "advanced", "He suggested me to apply for the job.", "me to apply", "that I apply", ["that I apply", "me apply", "me for applying"], "“Suggest” does not take “someone to do”. Say “suggested that I apply” or “suggested applying”."),
  e("e35", "advanced", "Scarcely I had reached the station when the train left.", "I had", "had I", ["had I", "I have", "have I"], "After “Scarcely” at the start, swap the order: Scarcely had I reached…"),
  e("e36", "advanced", "I would have went if you had told me.", "went", "gone", ["gone", "go", "going"], "After “would have”, use the past participle: would have gone."),
  e("e37", "advanced", "If I would have known, I would have come.", "would have known", "had known", ["had known", "have known", "knew"], "In the “if” part of a past condition, use the past perfect: If I had known…"),
  e("e38", "advanced", "She has a good command over English.", "over", "of", ["of", "on", "in"], "The phrase is “a good command of” a language."),
  e("e39", "advanced", "The committee comprises of five members.", "of", "", ["", "with", "in"], "“Comprises” needs no “of”. Say “comprises five members” or “consists of five members”."),
  e("e40", "advanced", "Each of the candidates have submitted the form.", "have", "has", ["has", "are", "were"], "The subject is “each”, which is singular: each … has."),
];

const o = (id: string, level: Level, sentence: string, hint: string, alt?: string[]): OrderItem => ({ id, level, sentence, hint, ...(alt ? { alt } : {}) });

export const ORDER_BANK: OrderItem[] = [
  // beginner
  o("o01", "beginner", "I go to college by bus.", "Start with the person: “I”."),
  o("o02", "beginner", "She drinks tea every morning.", "Who → does what → when."),
  o("o03", "beginner", "We have English class on Monday.", "The day comes at the end."),
  o("o04", "beginner", "My brother works in a bank.", "Start with “My brother”."),
  o("o05", "beginner", "The library opens at nine.", "Start with “The library”."),
  o("o06", "beginner", "Can I borrow your pen?", "A question: the helping verb comes first."),
  o("o07", "beginner", "I am from a small village.", "“I am from …”"),
  o("o08", "beginner", "Please close the door.", "A polite request starts with “Please”."),
  o("o09", "beginner", "They are playing cricket now.", "“now” goes last."),
  o("o10", "beginner", "He lives near the bus stand.", "Place words come after the verb."),
  // elementary
  o("o11", "elementary", "I was late because the bus broke down.", "Result first, then “because …”."),
  o("o12", "elementary", "Could you please repeat the question?", "Starts with “Could you”."),
  o("o13", "elementary", "My sister is studying to become a nurse.", "“to become” shows the purpose."),
  o("o14", "elementary", "We went to Mysuru last weekend.", "Time words go at the end."),
  o("o15", "elementary", "There are forty students in my class.", "Start with “There are”."),
  o("o16", "elementary", "I usually study in the evening.", "“usually” goes before the main verb."),
  o("o17", "elementary", "What time does the canteen close?", "Question word first: “What time”."),
  o("o18", "elementary", "She has never been to Mumbai.", "“never” sits between “has” and “been”."),
  o("o19", "elementary", "I would like a cup of coffee.", "“I would like …” is a polite way to ask."),
  o("o20", "elementary", "He forgot to bring his ID card.", "forgot + to + verb."),
  // intermediate
  o("o21", "intermediate", "I have been learning English for two years.", "have been + -ing + for + time."),
  o("o22", "intermediate", "If it rains, the match will be postponed.", "Start with the “If” part."),
  o("o23", "intermediate", "Could you tell me where the principal's office is?", "In an indirect question, the verb goes last."),
  o("o24", "intermediate", "I am looking forward to meeting you.", "looking forward to + -ing."),
  o("o25", "intermediate", "She asked me whether I had finished the assignment.", "“whether” introduces the reported question."),
  o("o26", "intermediate", "The results will be announced next week.", "Passive: will be + past participle."),
  o("o27", "intermediate", "I'd rather walk than wait for the bus.", "I’d rather A than B."),
  o("o28", "intermediate", "We should have started the project earlier.", "should have + past participle."),
  o("o29", "intermediate", "He is used to waking up early.", "be used to + -ing."),
  o("o30", "intermediate", "Unless you practise daily, you will not improve.", "Start with “Unless”."),
  // advanced
  o("o31", "advanced", "Had I known about the test, I would have prepared.", "Starts with “Had” (no “if”)."),
  o("o32", "advanced", "Not only did she win, but she also broke the record.", "Not only + did + subject …"),
  o("o33", "advanced", "The proposal, which was submitted last month, has been approved.", "The “which” clause sits inside commas."),
  o("o34", "advanced", "I would appreciate it if you could send me the details.", "I would appreciate it if …"),
  o("o35", "advanced", "It is essential that every student attend the orientation.", "It is essential that + subject + base verb."),
  o("o36", "advanced", "No sooner had we arrived than it started to rain.", "No sooner had … than …"),
  o("o37", "advanced", "Despite having little experience, he handled the interview well.", "Start with “Despite”."),
  o("o38", "advanced", "The more you read, the better you write.", "The more …, the better …"),
  o("o39", "advanced", "Rarely do we see such dedication in a beginner.", "Rarely + do + subject + verb."),
  o("o40", "advanced", "I am writing to request leave for three days.", "A formal letter opener: I am writing to …"),
];

/** Starter phrasebook suggestions (college + interview life). */
export const STARTER_PHRASES: { text: string; meaning: string; kannada: string; category: string }[] = [
  { text: "Could you please explain that again?", meaning: "Polite way to ask a teacher to repeat.", kannada: "ದಯವಿಟ್ಟು ಅದನ್ನು ಮತ್ತೊಮ್ಮೆ ವಿವರಿಸುತ್ತೀರಾ?", category: "college" },
  { text: "May I come in?", meaning: "Asking permission to enter a classroom or office.", kannada: "ನಾನು ಒಳಗೆ ಬರಬಹುದೇ?", category: "college" },
  { text: "I'd like to request a day's leave.", meaning: "Formal way to ask for leave.", kannada: "ನಾನು ಒಂದು ದಿನದ ರಜೆ ಕೇಳಲು ಬಯಸುತ್ತೇನೆ.", category: "college" },
  { text: "Thank you for your time.", meaning: "Polite ending for meetings and interviews.", kannada: "ನಿಮ್ಮ ಸಮಯಕ್ಕೆ ಧನ್ಯವಾದಗಳು.", category: "interview" },
  { text: "Could you tell me more about the role?", meaning: "A good question to ask at the end of an interview.", kannada: "ಈ ಕೆಲಸದ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು ತಿಳಿಸುತ್ತೀರಾ?", category: "interview" },
  { text: "I'm not sure, but I think…", meaning: "Honest way to give an answer you are unsure of.", kannada: "ನನಗೆ ಖಚಿತವಿಲ್ಲ, ಆದರೆ ನನ್ನ ಅನಿಸಿಕೆ…", category: "daily" },
  { text: "Sorry, I didn't catch that.", meaning: "Asking someone to repeat because you didn't hear.", kannada: "ಕ್ಷಮಿಸಿ, ನನಗೆ ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ.", category: "daily" },
  { text: "I look forward to hearing from you.", meaning: "Formal email ending.", kannada: "ನಿಮ್ಮ ಉತ್ತರಕ್ಕಾಗಿ ಎದುರು ನೋಡುತ್ತಿದ್ದೇನೆ.", category: "email" },
];
