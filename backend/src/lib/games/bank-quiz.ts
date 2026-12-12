import type { Level } from "./bank";

/**
 * Banks for the four quick-choice games (Fill the Gap, Spell Bee, Word Sprint, Say It Right).
 * Every item is checked by hand: exactly one option is right, and the others are clearly wrong
 * in standard English (not just "less common"). Unit-tested for shape in grade.test.ts.
 */

/** Fill the Gap: `sentence` holds one "___"; `answer` is one of `options`. */
export interface GapItem {
  id: string;
  level: Level;
  sentence: string;
  answer: string;
  options: string[];
  why: string;
}

/** Word Sprint: is the answer a synonym ("syn") or an opposite ("ant") of `word`? */
export interface SprintItem {
  id: string;
  level: Level;
  word: string;
  kind: "syn" | "ant";
  answer: string;
  options: string[];
}

/** Say It Right: the most natural, polite thing to say in a real situation. */
export interface PoliteItem {
  id: string;
  level: Level;
  situation: string;
  answer: string;
  options: string[];
  why: string;
}

/** Spell Bee: a commonly misspelled word. `alt` lists other accepted spellings (e.g. American). */
export interface SpellItem {
  id: string;
  level: Level;
  word: string;
  meaning: string;
  kannada: string;
  tip: string;
  alt?: string[];
}

const g = (id: string, level: Level, sentence: string, answer: string, wrong: [string, string, string], why: string): GapItem => ({ id, level, sentence, answer, options: [answer, ...wrong], why });

export const GAP_BANK: GapItem[] = [
  // beginner
  g("g01", "beginner", "She is good ___ maths.", "at", ["in", "on", "of"], "We are good at a subject or a skill: good at maths, good at cricket."),
  g("g02", "beginner", "I was born ___ 2005.", "in", ["on", "at", "since"], "Use “in” with years and months: in 2005, in June."),
  g("g03", "beginner", "The class starts ___ 9 o'clock.", "at", ["on", "in", "for"], "Use “at” with clock times: at 9 o’clock, at 4:30."),
  g("g04", "beginner", "We have a test ___ Monday.", "on", ["in", "at", "to"], "Use “on” with days and dates: on Monday, on 5 June."),
  g("g05", "beginner", "He is ___ honest man.", "an", ["a", "much", "any"], "The h in “honest” is silent, so the word starts with a vowel sound: an honest man."),
  g("g06", "beginner", "She wants to be ___ university professor.", "a", ["an", "any", "many"], "“University” starts with a “yoo” sound (a consonant sound), so we say “a university”."),
  g("g07", "beginner", "My father ___ in a bank.", "works", ["work", "working", "is work"], "He / she / it takes -s in the present simple: my father works."),
  g("g08", "beginner", "They ___ cricket every Sunday.", "play", ["plays", "are play", "playing"], "With they, use the base verb for habits: they play."),
  g("g09", "beginner", "There ___ a lot of water on the floor.", "is", ["are", "were", "have"], "“Water” is uncountable, so it takes a singular verb: there is a lot of water."),
  g("g10", "beginner", "I ___ my homework yesterday.", "did", ["do", "done", "doing"], "“Yesterday” is finished time, so use the past simple: I did."),
  g("g11", "beginner", "Please switch ___ the lights when you leave.", "off", ["of", "from", "at"], "“Switch off” stops a light or machine; “switch on” starts it. “Of” is a different word."),
  // elementary
  g("g12", "elementary", "I have been waiting ___ two hours.", "for", ["since", "from", "by"], "Use “for” with a length of time (for two hours) and “since” with a starting point (since 10 a.m.)."),
  g("g13", "elementary", "She has lived in Bengaluru ___ 2019.", "since", ["for", "from", "in"], "2019 is the starting point, and the action continues now: has lived … since 2019."),
  g("g14", "elementary", "Can you tell me the way ___ the library?", "to", ["for", "of", "at"], "We ask for “the way to” a place."),
  g("g15", "elementary", "He is married ___ my cousin.", "to", ["with", "by", "for"], "In English you are married to someone, not “married with”."),
  g("g16", "elementary", "I go to college ___ foot.", "on", ["with", "in", "at"], "We say “on foot”, but “by bus” and “by train”."),
  g("g17", "elementary", "She ___ to the temple every Friday.", "goes", ["go", "going", "gone"], "A habit with she takes the present simple with -es: she goes."),
  g("g18", "elementary", "Look! It ___ heavily.", "is raining", ["rains", "rain", "rained"], "“Look!” shows it is happening right now, so use the present continuous: it is raining."),
  g("g19", "elementary", "Did you ___ the news?", "hear", ["heard", "hearing", "hears"], "After did / didn’t, use the base verb: Did you hear …?"),
  g("g20", "elementary", "This is ___ best dosa in town.", "the", ["a", "an", "more"], "Superlatives (best, tallest, most famous) take “the”."),
  g("g21", "elementary", "Please reply ___ my email by Friday.", "to", ["for", "on", "at"], "You reply to a person or to a message: reply to my email."),
  g("g22", "elementary", "Ravi is the tallest boy ___ our class.", "in", ["at", "on", "between"], "With a group or place after a superlative, use “in”: the tallest boy in our class."),
  // intermediate
  g("g23", "intermediate", "I look forward to ___ you.", "meeting", ["meet", "met", "be meeting"], "In “look forward to”, “to” is a preposition, so the verb takes -ing: meeting."),
  g("g24", "intermediate", "If it rains tomorrow, we ___ the trip.", "will cancel", ["would cancel", "cancelled", "had cancelled"], "A real possibility in the future: If + present, will + verb."),
  g("g25", "intermediate", "By the time we reached the station, the train ___.", "had left", ["has left", "leaves", "was leave"], "The train left before we reached, so use the past perfect for the earlier action: had left."),
  g("g26", "intermediate", "She asked me where I ___.", "lived", ["did I live", "do I live", "was I live"], "A reported question uses normal word order, not question order: She asked me where I lived."),
  g("g27", "intermediate", "He insisted ___ paying the bill.", "on", ["to", "for", "in"], "The verb is “insist on” + -ing: he insisted on paying."),
  g("g28", "intermediate", "I have ___ to Mumbai twice.", "been", ["gone", "went", "go"], "“Have been to” means you visited and came back. “Have gone to” means the person is still there."),
  g("g29", "intermediate", "I wish I ___ more time to study.", "had", ["have", "will have", "am having"], "For a wish about the present, use the past form: I wish I had more time."),
  g("g30", "intermediate", "The meeting has been put ___ till next week.", "off", ["out", "away", "down"], "“Put off” means postpone: the meeting has been put off."),
  g("g31", "intermediate", "Each of the students ___ a laptop.", "has", ["have", "are having", "having"], "The subject is “each”, which is singular: each of the students has."),
  g("g32", "intermediate", "Unless you ___ harder, you will fail.", "work", ["don't work", "will work", "are work"], "“Unless” already means “if not”, so don’t add another “not”, and use the present: unless you work."),
  g("g33", "intermediate", "I'm not used ___ waking up so early.", "to", ["for", "with", "of"], "“Be used to” + -ing means be familiar with something: used to waking up."),
  // advanced
  g("g34", "advanced", "Hardly ___ the room when the lights went out.", "had I entered", ["I had entered", "I have entered", "have I entered"], "When “Hardly” starts the sentence, swap the subject and helping verb, and use the past perfect: Hardly had I entered…"),
  g("g35", "advanced", "It's high time we ___ for the exam.", "started preparing", ["start preparing", "will start preparing", "have started preparing"], "“It’s high time” is followed by a past form, even though it talks about now: it’s high time we started."),
  g("g36", "advanced", "If I ___ you, I would apologise.", "were", ["am", "will be", "have been"], "For an imaginary situation, use “If I were you …”."),
  g("g37", "advanced", "Not only ___ late, but he also forgot his ID card.", "was he", ["he was", "he is", "is he"], "After “Not only” at the start, swap subject and verb. The story is in the past, so: Not only was he late…"),
  g("g38", "advanced", "The new rule applies ___ all students.", "to", ["for", "on", "with"], "A rule applies to people. (“Apply for” means to ask for a job or a loan.)"),
  g("g39", "advanced", "He apologised ___ being late.", "for", ["of", "about", "on"], "You apologise to a person for something: apologised for being late."),
  g("g40", "advanced", "Had I known about the traffic, I ___ earlier.", "would have left", ["will leave", "would leave", "had left"], "“Had I known” is a past condition (= If I had known), so the result is “would have” + past participle."),
  g("g41", "advanced", "The suspect denied ___ the phone.", "stealing", ["to steal", "steal", "stole"], "“Deny” is followed by -ing: denied stealing."),
  g("g42", "advanced", "Scarcely had we sat down ___ the bell rang.", "when", ["than", "then", "that"], "The pairs are “scarcely / hardly … when” and “no sooner … than”."),
  g("g43", "advanced", "No sooner had the teacher left ___ the students started talking.", "than", ["when", "then", "that"], "“No sooner” always pairs with “than”: no sooner had … than …"),
  g("g44", "advanced", "The number of students in our college ___ increased this year.", "has", ["have", "are", "were"], "“The number of …” is singular, so it takes “has”. (“A number of students have …” is plural.)"),
  g("g45", "advanced", "I am writing to enquire ___ the internship.", "about", ["for", "of", "on"], "You enquire about something: I am writing to enquire about the internship."),
];

const s = (id: string, level: Level, word: string, kind: "syn" | "ant", answer: string, wrong: [string, string, string]): SprintItem => ({ id, level, word, kind, answer, options: [answer, ...wrong] });

export const SPRINT_BANK: SprintItem[] = [
  // beginner
  s("s01", "beginner", "big", "syn", "large", ["small", "tall", "fast"]),
  s("s02", "beginner", "happy", "syn", "glad", ["sad", "angry", "tired"]),
  s("s03", "beginner", "begin", "syn", "start", ["finish", "stop", "wait"]),
  s("s04", "beginner", "quick", "syn", "fast", ["slow", "late", "quiet"]),
  s("s05", "beginner", "hot", "ant", "cold", ["warm", "wet", "bright"]),
  s("s06", "beginner", "old", "ant", "new", ["big", "slow", "weak"]),
  s("s07", "beginner", "push", "ant", "pull", ["press", "hold", "lift"]),
  s("s08", "beginner", "easy", "ant", "difficult", ["simple", "light", "quick"]),
  s("s09", "beginner", "buy", "ant", "sell", ["pay", "spend", "take"]),
  s("s10", "beginner", "small", "syn", "little", ["huge", "long", "round"]),
  s("s11", "beginner", "shut", "syn", "close", ["open", "clean", "break"]),
  s("s12", "beginner", "early", "ant", "late", ["soon", "first", "fast"]),
  s("s13", "beginner", "rich", "ant", "poor", ["wealthy", "kind", "busy"]),
  // elementary
  s("s14", "elementary", "afraid", "syn", "scared", ["brave", "tired", "lonely"]),
  s("s15", "elementary", "brave", "ant", "cowardly", ["bold", "strong", "clever"]),
  s("s16", "elementary", "rude", "ant", "polite", ["angry", "loud", "proud"]),
  s("s17", "elementary", "accept", "ant", "refuse", ["receive", "agree", "allow"]),
  s("s18", "elementary", "enormous", "syn", "huge", ["tiny", "heavy", "wide"]),
  s("s19", "elementary", "increase", "ant", "decrease", ["raise", "improve", "grow"]),
  s("s20", "elementary", "silent", "syn", "quiet", ["noisy", "empty", "dark"]),
  s("s21", "elementary", "arrive", "ant", "depart", ["reach", "enter", "stay"]),
  s("s22", "elementary", "permit", "syn", "allow", ["forbid", "ask", "offer"]),
  s("s23", "elementary", "cheap", "ant", "expensive", ["low", "rare", "useful"]),
  s("s24", "elementary", "answer", "syn", "reply", ["question", "request", "story"]),
  s("s25", "elementary", "strong", "ant", "weak", ["heavy", "hard", "thin"]),
  // intermediate
  s("s26", "intermediate", "abundant", "syn", "plentiful", ["scarce", "ancient", "careful"]),
  s("s27", "intermediate", "temporary", "ant", "permanent", ["brief", "sudden", "modern"]),
  s("s28", "intermediate", "assist", "syn", "help", ["hinder", "insist", "advise"]),
  s("s29", "intermediate", "genuine", "syn", "real", ["fake", "rare", "gentle"]),
  s("s30", "intermediate", "expand", "ant", "shrink", ["extend", "explore", "explain"]),
  s("s31", "intermediate", "reluctant", "syn", "unwilling", ["eager", "relevant", "reliable"]),
  s("s32", "intermediate", "ancient", "ant", "modern", ["old", "foreign", "famous"]),
  s("s33", "intermediate", "frequently", "syn", "often", ["rarely", "quickly", "early"]),
  s("s34", "intermediate", "victory", "ant", "defeat", ["triumph", "battle", "success"]),
  s("s35", "intermediate", "obtain", "syn", "acquire", ["lose", "offer", "require"]),
  s("s36", "intermediate", "generous", "ant", "stingy", ["kind", "wealthy", "humble"]),
  s("s37", "intermediate", "rapid", "syn", "swift", ["sluggish", "steady", "rigid"]),
  // advanced
  s("s38", "advanced", "meticulous", "syn", "thorough", ["careless", "nervous", "generous"]),
  s("s39", "advanced", "candid", "syn", "frank", ["secretive", "bright", "sweet"]),
  s("s40", "advanced", "diligent", "ant", "lazy", ["hardworking", "honest", "timid"]),
  s("s41", "advanced", "transparent", "ant", "opaque", ["clear", "shiny", "fragile"]),
  s("s42", "advanced", "scarce", "syn", "rare", ["plentiful", "costly", "hidden"]),
  s("s43", "advanced", "hostile", "ant", "friendly", ["angry", "aggressive", "distant"]),
  s("s44", "advanced", "commence", "syn", "begin", ["conclude", "command", "comment"]),
  s("s45", "advanced", "conceal", "ant", "reveal", ["hide", "protect", "refuse"]),
  s("s46", "advanced", "prudent", "syn", "sensible", ["reckless", "proud", "punctual"]),
  s("s47", "advanced", "inevitable", "syn", "unavoidable", ["unlikely", "invisible", "unbearable"]),
  s("s48", "advanced", "optimistic", "ant", "pessimistic", ["hopeful", "energetic", "cheerful"]),
  s("s49", "advanced", "ambiguous", "ant", "clear", ["vague", "formal", "honest"]),
  s("s50", "advanced", "benevolent", "syn", "kind", ["cruel", "wealthy", "famous"]),
];

const p = (id: string, level: Level, situation: string, answer: string, wrong: string[], why: string): PoliteItem => ({ id, level, situation, answer, options: [answer, ...wrong], why });

export const POLITE_BANK: PoliteItem[] = [
  // beginner
  p("p01", "beginner", "You are late for class and the door is closed. You knock and say:", "May I come in, ma'am?", ["I am coming inside.", "Give me entry, ma'am.", "Open, I want to come."], "“May I come in?” is the standard polite way to ask to enter a classroom or an office."),
  p("p02", "beginner", "At a shop, you want to look at a shirt on the shelf.", "Could you show me that shirt, please?", ["Show that shirt.", "I want that shirt, give.", "You show me shirt."], "“Could you … please?” turns an order into a polite request."),
  p("p03", "beginner", "Someone thanks you for helping them carry their bags.", "You're welcome.", ["Mention not.", "No thanks.", "OK, fine."], "“Mention not” is a word-for-word translation. Say “You’re welcome” or “No problem”."),
  p("p04", "beginner", "You did not hear what your friend's mother said on the phone.", "Sorry, could you say that again?", ["What?", "Repeat.", "Say it again, I didn't listen."], "Start with “Sorry” and ask, don’t order. A bare “What?” or “Repeat.” sounds rude."),
  p("p05", "beginner", "You bump into someone in the canteen queue.", "Oh, sorry! Are you OK?", ["Watch where you are going.", "Sorry for the inconvenience caused.", "It happens."], "A quick, warm “Sorry!” is natural. “Sorry for the inconvenience caused” sounds like an official notice."),
  p("p06", "beginner", "You meet a new classmate for the first time.", "Hi, I'm Kavya. Nice to meet you.", ["Myself Kavya.", "I am Kavya. What is your good name?", "Tell your name."], "Say “I’m …” or “My name is …”. “Myself Kavya” and “good name” are Indian-English translations."),
  p("p07", "beginner", "In the library, you want to borrow a pen from the student next to you.", "Could I borrow your pen for a minute?", ["Give your pen.", "I am needing your pen.", "You have pen? Give me."], "“Could I borrow …?” is polite, and “for a minute” shows you will return it soon."),
  p("p08", "beginner", "Your teacher asks if you have finished the homework. You have not.", "Sorry, ma'am, I haven't finished it yet. I'll submit it tomorrow.", ["No.", "Not done, ma'am.", "I didn't do the needful."], "Say sorry, be honest, and say when you will finish it."),
  p("p09", "beginner", "A tourist at Mysuru Palace asks you the way to the museum. You don't know it.", "Sorry, I'm not sure. You could ask at the ticket counter.", ["I don't know.", "Don't ask me.", "Go and ask somebody."], "Even when you can’t help, say sorry and suggest someone who can."),
  // elementary
  p("p10", "elementary", "You call the college office to ask about the fee payment.", "Good morning. I'm calling to ask about the last date for paying the fee.", ["Hello, who is speaking? Tell me the fee date.", "Hello, fee date when?", "Good morning, I am having one doubt about fees."], "Greet, then say why you are calling. In English a “doubt” is a feeling of uncertainty; for a question, say “I have a question”."),
  p("p11", "elementary", "At the bank counter, you want to deposit some cash.", "Good morning. I'd like to deposit some cash, please.", ["I want to put money. Do it fast.", "Deposit this.", "Kindly do the needful for my deposit."], "“I’d like to …, please” is the polite way to ask for a service."),
  p("p12", "elementary", "At the railway reservation counter, you need a ticket to Hubballi.", "One sleeper ticket to Hubballi for tomorrow, please.", ["Give one ticket Hubballi.", "I want ticket. Hubballi.", "Hubballi ticket, quickly."], "At a busy counter, short is fine, but give the details clearly and add “please”."),
  p("p13", "elementary", "You need the hostel warden's permission to go home this weekend.", "Sir, may I go home this weekend? My parents have asked me to visit.", ["Sir, I am going home this weekend.", "Sir, give permission, I am going.", "Sir, I want to go home, OK?"], "When you need permission, ask (“May I …?”) and give a short reason. Don’t just announce it."),
  p("p14", "elementary", "A friend invites you to a birthday party, but you cannot go.", "Thanks so much for inviting me! I'm sorry, I can't make it this time.", ["I can't come.", "No, I am busy.", "I will try to come."], "Thank them, then say no kindly. Don’t say “I will try” when you already know you can’t go."),
  p("p15", "elementary", "You have finished eating at a restaurant and want the bill.", "Could we have the bill, please?", ["Bring the bill.", "Bill, bill!", "I want the bill now."], "“Could we have …, please?” is the usual polite way to ask a waiter."),
  p("p16", "elementary", "You want to ask a senior student for their old physics textbook.", "Hi! If you don't need your old physics textbook any more, could I borrow it?", ["Give me your old textbook.", "Your old book, I will take.", "Senior, book is needed."], "“If you don’t need it, could I …?” makes it easy for the other person to say yes or no."),
  p("p17", "elementary", "You call a classmate's number and someone asks, “Who is this?”", "Hi, this is Arjun from the second-year B.Com class.", ["I am Arjun speaking.", "Myself Arjun.", "Who are you?"], "On the phone, introduce yourself with “This is …” and say how you know the person."),
  // intermediate
  p("p18", "intermediate", "You are emailing a professor you have never met to ask for a meeting.", "Dear Professor Rao, I am a second-year student in your department. Could I meet you this week to discuss my project?", ["Hi Sir, I want to meet you. Tell me when you are free.", "Respected Sir, kindly grant me an appointment at the earliest and do the needful.", "Hey Prof, can we meet?"], "A good first email uses the person’s name, says who you are, and makes one clear, polite request."),
  p("p19", "intermediate", "In a job interview, the interviewer says, “Tell me about yourself.”", "I recently finished my BCA at a college in Mysuru. I enjoy building small web apps, and I'm looking for a role where I can grow as a developer.", ["Myself Priya. My native place is Mandya and my father is a farmer.", "Everything is there in my resume, sir.", "What do you want to know?"], "Talk about your studies, skills and goals, and start with “I …”. Family details are not what the interviewer is asking about."),
  p("p20", "intermediate", "A job interview is ending. You want to leave a good impression.", "Thank you for your time. I look forward to hearing from you.", ["When will you tell me the result?", "OK, bye sir.", "Please select me, sir. I really need this job."], "Thank the interviewer and end on a confident, polite note."),
  p("p21", "intermediate", "Your manager gives you a task, but the deadline looks too short.", "I can start right away, but I may need until Thursday. Would that work?", ["Not possible.", "I will try my level best.", "Why so less time?"], "Be honest about the time and offer a solution. “Try my level best” and “so less time” are Indian-English phrases."),
  p("p22", "intermediate", "You missed a call from your professor. You call back and she answers.", "Good afternoon, ma'am. This is Meena. Sorry I missed your call. Is this a good time to talk?", ["Ma'am, you called?", "Who called me from this number?", "Ma'am, I am returning back your call."], "Say who you are, apologise for missing the call, and check that it is a good time."),
  p("p23", "intermediate", "You need a report from a colleague in another department.", "Hi Sunil, could you please share the March sales report when you get a chance?", ["Send me the March report.", "Please do the needful regarding the report.", "Send the report ASAP, it is urgent."], "Use their name, ask clearly for the exact thing, and be polite about the timing."),
  p("p24", "intermediate", "A customer-care agent cannot solve your problem, and you want to talk to someone senior.", "I understand you're trying to help. Could I please speak to your supervisor?", ["You are useless. Give the phone to your boss.", "Connect me to the higher authority immediately.", "I want to complain about you."], "Stay calm and polite. Thank the person for trying, then ask for a supervisor."),
  p("p25", "intermediate", "You were ill and need more time for an assignment.", "Dear Professor, I was ill last week and couldn't finish the assignment. Would it be possible to submit it by Monday?", ["Sir, I need more time. Please adjust.", "Sir, extend the date for me.", "Sir, my assignment is pending, kindly do the needful."], "Give the reason, then ask a clear question with a new date: “Would it be possible to …?”"),
  p("p26", "intermediate", "Late at night, the student in the next hostel room is playing loud music.", "Sorry to bother you, but could you turn the music down a little? I have an exam tomorrow.", ["Stop the music now.", "Are you mad? It's midnight!", "I will complain to the warden."], "“Sorry to bother you, but could you …?” is a friendly way to ask someone to change what they are doing."),
  // advanced
  p("p27", "advanced", "You are writing a leave email to your manager.", "Hi Anita, I'd like to take leave on Friday for a family function. I'll finish the client report by Thursday.", ["Respected Madam, I humbly request you to kindly grant me leave as I am going to my native.", "I am on leave Friday.", "Ma'am, tomorrow I won't come."], "Give the date and reason, and say how your work is covered. “My native” is not English; say “my hometown”."),
  p("p28", "advanced", "In a meeting, you disagree with a senior colleague's idea.", "I see your point, but I'm not sure it will work for small clients. Could we test it first?", ["You are wrong.", "With due respect, your idea is useless.", "I disagree. Next point."], "Acknowledge the idea, explain your concern, and suggest a way forward."),
  p("p29", "advanced", "A week ago you emailed a company about an internship and got no reply.", "Hi Mr Shah, I'm just following up on my email from last week about the internship. Please let me know if you need anything else from me.", ["Why haven't you replied to my email?", "Reminder!!! Please reply.", "Sir, kindly revert back at the earliest."], "A follow-up should be short and friendly. “Revert back” is not standard; say “reply”."),
  p("p30", "advanced", "You have to decline a job offer because you accepted another one.", "Thank you so much for the offer. After careful thought, I have decided to accept another position. I hope our paths cross again.", ["I got a better offer, so no.", "Sorry, not interested.", "I will not be joining. Please adjust."], "Thank them, give a short, honest reason, and keep the door open."),
  p("p31", "advanced", "During a lecture, you want to ask your professor a question.", "Sorry to interrupt, sir. Could you explain the last step once more?", ["Sir, sir, stop, I have a doubt.", "Sir, repeat that.", "Sir, what you said is not clear to anybody."], "Apologise for interrupting and ask about the exact part you missed."),
  p("p32", "advanced", "You find a mistake in a report your team has already sent to a client.", "I'm sorry, there was an error in the figures on page 3. I've attached the corrected report.", ["There was a small mistake, adjust it.", "Mistakes happen. Please ignore it.", "The error happened from the system side."], "Own the mistake, say exactly what was wrong, and send the fix."),
  p("p33", "advanced", "An HR manager asks about your salary expectations.", "Based on my skills and the market rate, I'm looking for around ₹4.5 lakh a year, but I'm open to discussion.", ["Whatever you give, sir.", "I want more than my friend got.", "Tell me your best offer first, then I will decide."], "Give a reasonable figure with a reason, and show you are open to talking."),
  p("p34", "advanced", "A professor wrote you a recommendation letter, and you got the admission.", "Dear Dr Kumar, thank you for writing my recommendation letter. I got the admission, and I'm very grateful for your support.", ["Sir, thanks for the letter. It worked.", "Thanks a lot sir for the needful done.", "Dear Sir, I got admission. OK, bye."], "Say thank you warmly, share the good news, and mention what their help meant."),
];

const w = (id: string, level: Level, word: string, meaning: string, kannada: string, tip: string, alt?: string[]): SpellItem => ({ id, level, word, meaning, kannada, tip, ...(alt ? { alt } : {}) });

export const SPELL_BANK: SpellItem[] = [
  // beginner
  w("w01", "beginner", "because", "for the reason that", "ಏಕೆಂದರೆ", "be + cause: “Big Elephants Can Always Understand Small Elephants.”"),
  w("w02", "beginner", "friend", "a person you like and trust", "ಸ್ನೇಹಿತ", "i before e: fr-ie-nd. A friend to the end."),
  w("w03", "beginner", "beautiful", "very pretty or lovely", "ಸುಂದರ", "Starts with “beau”: b-e-a-u-tiful."),
  w("w04", "beginner", "Wednesday", "the day after Tuesday", "ಬುಧವಾರ", "Say it slowly in your head: Wed-nes-day. The first d is silent."),
  w("w05", "beginner", "February", "the second month of the year", "ಫೆಬ್ರವರಿ", "Feb-ru-ary: don’t forget the r after b."),
  w("w06", "beginner", "tomorrow", "the day after today", "ನಾಳೆ", "One m, two r’s: to-mor-row."),
  w("w07", "beginner", "people", "men, women and children", "ಜನರು", "p-e-o-p-l-e: the o is silent."),
  w("w08", "beginner", "answer", "a reply to a question", "ಉತ್ತರ", "There is a silent w: ans-w-er."),
  w("w09", "beginner", "address", "where someone lives or works", "ವಿಳಾಸ", "Double d, double s: a-dd-re-ss."),
  w("w10", "beginner", "different", "not the same", "ಬೇರೆ", "Double f: di-ff-er-ent."),
  w("w11", "beginner", "library", "a place with books you can borrow", "ಗ್ರಂಥಾಲಯ", "Two r’s: li-br-ar-y."),
  w("w12", "beginner", "minute", "sixty seconds", "ನಿಮಿಷ", "min-ute: ends with a silent e."),
  // elementary
  w("w13", "elementary", "receive", "to get something that is given or sent to you", "ಸ್ವೀಕರಿಸು", "i before e, except after c: re-c-ei-ve."),
  w("w14", "elementary", "believe", "to think that something is true", "ನಂಬು", "Never believe a lie: be-l-ie-ve."),
  w("w15", "elementary", "separate", "apart; not joined together", "ಪ್ರತ್ಯೇಕ", "There is “a rat” in sep-a-rat-e."),
  w("w16", "elementary", "government", "the group of people who rule a country or state", "ಸರ್ಕಾರ", "govern + ment: don’t drop the n."),
  w("w17", "elementary", "environment", "the natural world around us", "ಪರಿಸರ", "environ + ment: n before m."),
  w("w18", "elementary", "calendar", "a chart showing the days and months of a year", "ದಿನದರ್ಶಿಕೆ", "It ends in -ar: calend-ar."),
  w("w19", "elementary", "grammar", "the rules of a language", "ವ್ಯಾಕರಣ", "Double m, and it ends in -ar: gra-mm-ar."),
  w("w20", "elementary", "business", "buying and selling; a company", "ವ್ಯಾಪಾರ", "bus + i + ness: there is a bus in business."),
  w("w21", "elementary", "probably", "very likely", "ಬಹುಶಃ", "prob-ab-ly: “probable” + ly, with the le dropped."),
  w("w22", "elementary", "neighbour", "a person who lives next to you", "ನೆರೆಯವರು", "neigh-bour: British spelling keeps the u (American “neighbor” is also accepted).", ["neighbor"]),
  w("w23", "elementary", "until", "up to a certain time", "ತನಕ", "Only one l at the end: un-til."),
  w("w24", "elementary", "tongue", "the soft part in your mouth that helps you taste", "ನಾಲಿಗೆ", "Ends in -gue: ton-gue."),
  // intermediate
  w("w25", "intermediate", "necessary", "needed; that you must have", "ಅಗತ್ಯ", "One collar, two sleeves: one c, double s."),
  w("w26", "intermediate", "accommodation", "a place to stay or live", "ವಸತಿ", "It is big enough for double c and double m: a-cc-o-mm-odation."),
  w("w27", "intermediate", "definitely", "for sure; without doubt", "ಖಂಡಿತವಾಗಿ", "There is “finite” inside: de-finite-ly. No a."),
  w("w28", "intermediate", "occasion", "a special event or time", "ಸಂದರ್ಭ", "Double c, single s: o-cc-a-s-ion."),
  w("w29", "intermediate", "embarrass", "to make someone feel shy and awkward", "ಮುಜುಗರಪಡಿಸು", "Double r, double s: emba-rr-a-ss."),
  w("w30", "intermediate", "committee", "a group of people chosen to decide things", "ಸಮಿತಿ", "Double m, double t, double e: co-mm-i-tt-ee."),
  w("w31", "intermediate", "recommend", "to suggest that something is good", "ಶಿಫಾರಸು ಮಾಡು", "One c, double m: re-c-o-mm-end."),
  w("w32", "intermediate", "occurred", "happened", "ಸಂಭವಿಸಿತು", "Double c, double r: o-cc-u-rr-ed."),
  w("w33", "intermediate", "privilege", "a special right or advantage", "ವಿಶೇಷ ಸವಲತ್ತು", "No d: privi-lege, ending just like “college”."),
  w("w34", "intermediate", "independent", "free; not controlled by others", "ಸ್ವತಂತ್ರ", "All e’s, and it ends in -ent: ind-e-pend-e-nt."),
  w("w35", "intermediate", "maintenance", "keeping something in good condition", "ನಿರ್ವಹಣೆ", "main-ten-ance: the verb is “maintain”, but the noun drops the i."),
  w("w36", "intermediate", "guarantee", "a firm promise", "ಖಾತರಿ", "gu-ar-an-tee: a silent u after g, and double e at the end."),
  w("w37", "intermediate", "pronunciation", "the way a word is said", "ಉಚ್ಚಾರಣೆ", "There is no “noun” inside: pro-nun-ci-a-tion (but the verb is “pronounce”)."),
  // advanced
  w("w38", "advanced", "conscientious", "careful to do your work well and honestly", "ಕರ್ತವ್ಯನಿಷ್ಠ", "Think con + science + tious, then drop the “ce” of science: con-scien-tious."),
  w("w39", "advanced", "entrepreneur", "a person who starts a business", "ಉದ್ಯಮಿ", "entre-pre-neur: it comes from French, so it ends in -eur."),
  w("w40", "advanced", "questionnaire", "a printed list of questions for a survey", "ಪ್ರಶ್ನಾವಳಿ", "question + naire: double n."),
  w("w41", "advanced", "millennium", "a period of a thousand years", "ಸಹಸ್ರಮಾನ", "Double l, double n: mi-ll-e-nn-ium."),
  w("w42", "advanced", "liaison", "communication or contact between groups", "ಸಂಪರ್ಕ", "Two i’s around the a: l-i-a-i-son."),
  w("w43", "advanced", "bureaucracy", "a system with many officials and rules", "ಅಧಿಕಾರಶಾಹಿ", "bureau + cracy: b-u-r-e-a-u."),
  w("w44", "advanced", "conscious", "awake and aware of what is around you", "ಪ್ರಜ್ಞೆಯುಳ್ಳ", "con + sci + ous: the “sci” sounds like “sh”."),
  w("w45", "advanced", "acquaintance", "a person you know a little", "ಪರಿಚಯಸ್ಥ", "ac + quaint + ance: there is a c before the q."),
  w("w46", "advanced", "miscellaneous", "of many different kinds", "ವಿವಿಧ", "mis + cell + aneous: double l, and a c after the s."),
  w("w47", "advanced", "surveillance", "close watching, for example by CCTV cameras", "ಕಣ್ಗಾವಲು", "survei + llance: double l, and the i stays."),
  w("w48", "advanced", "rhythm", "a regular, repeated beat in music or speech", "ಲಯ", "No ordinary vowels, just y: “Rhythm Helps Your Two Hips Move.”"),
  w("w49", "advanced", "exaggerate", "to make something sound bigger than it is", "ಉತ್ಪ್ರೇಕ್ಷಿಸು", "Double g, single r: exa-gg-e-r-ate."),
  w("w50", "advanced", "occurrence", "something that happens; an event", "ಘಟನೆ", "Double c, double r, and it ends in -ence: o-cc-u-rr-ence."),
];
