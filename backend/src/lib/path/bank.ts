/**
 * Placement question bank: 50 items, CEFR A1–C1 × four skills, set in an Indian college context.
 * `options[0]` is always the correct answer in this file; the server shuffles options per test and grades by
 * the shown order, so the client never sees which option is right until it has answered.
 * Listening items carry `audio` (spoken by the browser); the transcript is never shown with the question.
 */
export const CEFR = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Cefr = (typeof CEFR)[number];
export const SKILLS = ["grammar", "vocabulary", "reading", "listening"] as const;
export type Skill = (typeof SKILLS)[number];

export interface BankItem {
  id: string;
  level: Cefr;
  skill: Skill;
  prompt: string;
  passage?: string;
  audio?: string;
  options: string[]; // options[0] is correct
  why: string;
}

const q = (id: string, level: Cefr, skill: Skill, prompt: string, options: string[], why: string, extra: { passage?: string; audio?: string } = {}): BankItem => ({
  id,
  level,
  skill,
  prompt,
  options,
  why,
  ...extra,
});

export const BANK: BankItem[] = [
  /* ───────── A1 ───────── */
  q("a1-g1", "A1", "grammar", "I ___ a first-year BCom student.", ["am", "is", "are", "be"], "With “I” we use “am”."),
  q("a1-g2", "A1", "grammar", "My roommate ___ tea every morning in the hostel.", ["drinks", "drink", "drinking", "is drink"], "Simple present with he/she/it adds -s: drinks."),
  q("a1-g3", "A1", "grammar", "There ___ two fans in our classroom.", ["are", "is", "am", "be"], "“Two fans” is plural, so “there are”."),
  q("a1-v1", "A1", "vocabulary", "The place in college where you buy snacks and lunch is the ___.", ["canteen", "library", "exam hall", "bus stand"], "A canteen sells food and drinks."),
  q("a1-v2", "A1", "vocabulary", "The opposite of “early” is ___.", ["late", "fast", "first", "soon"], "Early ↔ late."),
  q("a1-r1", "A1", "reading", "When does Ravi take the bus?", ["At 8:15 a.m.", "At 9 a.m.", "At 8:50 a.m.", "In the evening"], "The text says he takes the bus at 8:15.", {
    passage: "Ravi lives in the boys' hostel. His classes start at 9 a.m. He takes the college bus at 8:15.",
  }),
  q("a1-r2", "A1", "reading", "When can you NOT use the library?", ["On Sunday", "On Monday", "In the morning", "On Saturday"], "The notice says it is closed on Sunday.", {
    passage: "LIBRARY NOTICE: Open Monday to Saturday, 9 a.m. – 6 p.m. Closed on Sunday.",
  }),
  q("a1-l1", "A1", "listening", "Where is Kavya from?", ["Mysuru", "Mangaluru", "Mumbai", "Madurai"], "She says: “I am from Mysuru.”", { audio: "Hello, my name is Kavya and I am from Mysuru." }),
  q("a1-l2", "A1", "listening", "What time does the bus leave?", ["7:00", "11:00", "7:30", "2:00"], "“Seven o'clock” means 7:00.", { audio: "The bus to Hassan leaves at seven o'clock." }),
  q("a1-l3", "A1", "listening", "What does the student want?", ["A pen", "A book", "Some water", "A ticket"], "She asks: “Can I borrow your pen?”", { audio: "Excuse me, can I borrow your pen, please?" }),

  /* ───────── A2 ───────── */
  q("a2-g1", "A2", "grammar", "Yesterday we ___ to the bus stand late and missed the bus.", ["went", "go", "gone", "going"], "“Yesterday” needs the simple past: went."),
  q("a2-g2", "A2", "grammar", "She is ___ than her brother at maths.", ["better", "more good", "best", "gooder"], "Comparative of “good” is “better”."),
  q("a2-g3", "A2", "grammar", "I have lived in Bengaluru ___ 2022.", ["since", "for", "from", "at"], "“Since” + a starting point in time (2022)."),
  q("a2-v1", "A2", "vocabulary", "The exam results will be ___ on the college website on Friday.", ["announced", "pronounced", "invented", "borrowed"], "Results are “announced” (made public)."),
  q("a2-v2", "A2", "vocabulary", "Most students pay at the canteen counter by scanning a QR code with a ___.", ["UPI app", "hall ticket", "library card", "bus pass"], "UPI apps are used to pay by scanning a QR code."),
  q("a2-r1", "A2", "reading", "What should students bring?", ["Their resume", "Their hall ticket", "A laptop", "Lunch"], "The notice ends: “Bring your resume.”", {
    passage: "NOTICE: The placement training session for final-year students is moved from Monday to Wednesday, 2 p.m., in Seminar Hall 2. Bring your resume.",
  }),
  q("a2-r2", "A2", "reading", "Why is Anil changing the plan?", ["His lab is taking longer", "He is ill", "The library is closed", "He is already at the canteen"], "“My lab is extended” means it is taking longer.", {
    passage: "Hi Priya, I can't come to the library at 4. My lab is extended. Can we meet at 5:30 near the canteen instead? – Anil",
  }),
  q("a2-l1", "A2", "listening", "What is the last time to submit the assignment?", ["Thursday evening", "Friday", "Thursday morning", "Next week"], "The speaker says “before Thursday evening, not on Friday”.", {
    audio: "Please submit your assignment before Thursday evening, not on Friday.",
  }),
  q("a2-l2", "A2", "listening", "What does the speaker want to know?", ["Where the bus goes", "The ticket price", "When the bus leaves", "Where the market is"], "She asks whether the bus goes to the station or only to the market.", {
    audio: "Excuse me, does this bus go to the railway station, or only to the city market?",
  }),
  q("a2-v3", "A2", "vocabulary", "I forgot my ID card, so the security guard did not ___ me enter the campus.", ["let", "allow", "permit", "make"], "“Let someone do” has no “to”; allow/permit need “to enter”."),

  /* ───────── B1 ───────── */
  q("b1-g1", "B1", "grammar", "If it rains tomorrow, the sports day ___ postponed.", ["will be", "would be", "is being", "was"], "First conditional: if + present, will + verb."),
  q("b1-g2", "B1", "grammar", "I ___ for forty minutes when the bus finally arrived.", ["had been waiting", "have waited", "am waiting", "wait"], "An action continuing up to a past moment: past perfect continuous."),
  q("b1-g3", "B1", "grammar", "The professor asked us ___ our phones during the exam.", ["not to use", "to not using", "don't use", "not use"], "Reported instruction: ask someone (not) to + verb."),
  q("b1-v1", "B1", "vocabulary", "Before the interview, I ___ my answers in front of a mirror.", ["rehearsed", "repaired", "reminded", "refused"], "To rehearse is to practise before the real event."),
  q("b1-v2", "B1", "vocabulary", "The canteen raised its prices again, so many students are ___ about it.", ["complaining", "explaining", "applying", "admiring"], "Complain about something you are unhappy with."),
  q("b1-v3", "B1", "vocabulary", "“Can you fill in for me at the front desk tomorrow?” — “fill in for” means…", ["take my place", "complete a form for me", "complain about me", "pay for me"], "To fill in for someone is to do their job for a short time."),
  q("b1-r1", "B1", "reading", "A student with an evening internship should…", ["get a letter from the HoD and show it to the warden", "come back before 10 p.m.", "ask the security guard at the gate", "move out of the hostel"], "The notice asks for a signed HoD letter shown to the warden.", {
    passage: "From next month, hostel gates will close at 9:30 p.m. instead of 10 p.m. Students who need to return later because of internships must get a signed letter from their head of department and show it to the warden.",
  }),
  q("b1-r2", "B1", "reading", "Who can register for the drive?", ["Students with no backlogs and 60% or more", "All final-year students", "Anyone who registers by 14 March", "Students with one backlog"], "Both conditions are needed: no pending backlogs and at least 60%.", {
    passage: "Infotech Solutions will visit the campus on 14 March. Only students with no pending backlogs and at least 60% aggregate may register. Registration closes on 10 March at midnight.",
  }),
  q("b1-l1", "B1", "listening", "Why isn't the speaker going to the movie?", ["They must finish a lab record", "They don't like movies", "They have already seen it", "They have no money"], "“I've got a lab record to complete by tomorrow.”", {
    audio: "I'd have joined you for the movie, but I've got a lab record to complete by tomorrow.",
  }),
  q("b1-l2", "B1", "listening", "When will they reach Mysuru?", ["At 10:30", "At 9:50", "At 10:40", "At 10:00"], "“Half past ten” is 10:30.", {
    audio: "The train is running forty minutes late, so we'll reach Mysuru at half past ten.",
  }),

  /* ───────── B2 ───────── */
  q("b2-g1", "B2", "grammar", "Hardly ___ the hall when the power went off.", ["had we entered", "we had entered", "did we entered", "we entered"], "After “Hardly” at the start, invert: had we entered."),
  q("b2-g2", "B2", "grammar", "The project, ___ was submitted late, still got good marks.", ["which", "that", "what", "who"], "Between commas (non-defining clause) use “which”, not “that”."),
  q("b2-g3", "B2", "grammar", "I wish I ___ more attention in the first-semester maths classes.", ["had paid", "paid", "have paid", "would pay"], "A regret about the past: wish + past perfect."),
  q("b2-g4", "B2", "grammar", "She is used to ___ in front of large audiences.", ["speaking", "speak", "spoke", "have spoken"], "“Be used to” is followed by -ing."),
  q("b2-v1", "B2", "vocabulary", "The HR manager liked her ___ answers; she never went off-topic.", ["concise", "lengthy", "vague", "repetitive"], "Concise = short and clear."),
  q("b2-v2", "B2", "vocabulary", "The company decided to ___ the interview because the manager was unwell.", ["postpone", "prolong", "propose", "pretend"], "Postpone = move to a later time."),
  q("b2-r1", "B2", "reading", "What is the main point?", ["Online classes were flexible but made motivation harder", "Students preferred online classes", "Travelling to college was too expensive", "Classmates were not helpful"], "The sentence contrasts flexibility with lower motivation.", {
    passage: "Although online classes offered flexibility, many students in our survey said they found it harder to stay motivated without the routine of travelling to college and meeting classmates.",
  }),
  q("b2-r2", "B2", "reading", "What do the critics think?", ["The sessions are too general to be useful", "Marks matter more than communication", "Attendance should be optional for everyone", "Employers don't value communication"], "“Too generic to help” means too general to be useful.", {
    passage: "The college has made attendance at soft-skills sessions compulsory, arguing that employers increasingly value communication over marks. Critics, however, say the sessions are too generic to help.",
  }),
  q("b2-l1", "B2", "listening", "What was the main problem with the presentation?", ["It was too long", "It had no data", "The speaker was nervous", "The slides were missing"], "“It ran far too long and lost the audience.”", {
    audio: "Frankly, the presentation had good data, but it ran far too long and lost the audience halfway through.",
  }),
  q("b2-l2", "B2", "listening", "What happens if the fee deadline is not extended?", ["Some students won't be able to register", "The fee will be reduced", "Rural students will get scholarships", "Registration will close early"], "“Unless … extended, quite a few students won't be able to register.”", {
    audio: "Unless the fee deadline is extended, quite a few students from rural areas won't be able to register this semester.",
  }),

  /* ───────── C1 ───────── */
  q("c1-g1", "C1", "grammar", "Not until the results were announced ___ how close the competition had been.", ["did we realise", "we realised", "we did realise", "had we realise"], "“Not until …” at the start causes inversion: did we realise."),
  q("c1-g2", "C1", "grammar", "Had I known about the scholarship earlier, I ___ for it.", ["would have applied", "will apply", "would apply", "applied"], "Inverted third conditional: Had I known …, I would have applied."),
  q("c1-g3", "C1", "grammar", "The committee insisted that every candidate ___ the original certificates.", ["bring", "brings", "brought", "will bring"], "After “insist that”, formal English uses the base form (subjunctive)."),
  q("c1-v1", "C1", "vocabulary", "Her argument was so ___ that even the sceptical panel members agreed.", ["compelling", "complacent", "compulsory", "complicit"], "Compelling = convincing."),
  q("c1-v2", "C1", "vocabulary", "Instead of giving a straight answer, the candidate kept ___ the question.", ["evading", "evoking", "invading", "evolving"], "To evade a question is to avoid answering it."),
  q("c1-v3", "C1", "vocabulary", "“To read between the lines” means to…", ["understand a meaning that is not said directly", "read very slowly", "skip some lines", "read aloud to a group"], "It means noticing the hidden or implied meaning."),
  q("c1-r1", "C1", "reading", "The writer suggests the growth is…", ["possibly temporary", "fully deserved", "invented by the media", "caused by better products"], "Growth financed by discounts that “cannot be sustained” may not last.", {
    passage: "While the start-up's rapid growth has been widely celebrated, a closer look at its accounts suggests that much of it was financed by heavy discounts that cannot be sustained indefinitely.",
  }),
  q("c1-r2", "C1", "reading", "What is the writer's attitude to the policy?", ["Doubtful that it will work in practice", "Strongly against it", "Completely confident", "Not interested"], "“Whether it will survive contact with the realities…” expresses doubt.", {
    passage: "The new policy is well-intentioned; whether it will survive contact with the realities of understaffed rural colleges is another matter.",
  }),
  q("c1-l1", "C1", "listening", "What does the speaker imply?", ["The organisers didn't check the venue", "The projector was brand new", "The venue was perfect", "The speaker organised the event"], "“Had the organisers bothered to check…” implies they did not.", {
    audio: "Had the organisers bothered to check the venue beforehand, the whole fiasco with the projector could easily have been avoided.",
  }),
  q("c1-l2", "C1", "listening", "What does the speaker think about the plan?", ["It should be tried before it is rejected", "It is perfect", "It should be cancelled now", "The pilot has already failed"], "“Writing it off before we've even piloted it seems premature.”", {
    audio: "I'm not saying the plan is flawless, but writing it off before we've even piloted it seems a bit premature.",
  }),
];

export const BANK_BY_ID = new Map(BANK.map((i) => [i.id, i]));
