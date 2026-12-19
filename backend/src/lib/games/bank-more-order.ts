import type { Level, OrderItem } from "./bank";

/**
 * More Sentence Order items (hand-checked). Most sentences have only one natural order; where another order is
 * also natural (a moved time or place phrase, for example), it is listed in `alt`.
 *
 * The learner can only build orders out of the sentence's own tiles, and a tile keeps its punctuation and capital
 * (e.g. "morning." stays one tile). So each `alt` is written naturally here and turned into the matching
 * arrangement of tiles by `asTiles`. Validated in bank-more-grammar.test.ts.
 */
const toks = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const bare = (t: string) =>
  t
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");

/** A naturally written alternative, rebuilt from the sentence's own tiles (unchanged if a word has no tile). */
export function asTiles(sentence: string, alt: string): string {
  const tiles = toks(sentence);
  const used = new Set<number>();
  const out: string[] = [];
  for (const w of toks(alt)) {
    const i = tiles.findIndex((t, k) => !used.has(k) && bare(t) === bare(w));
    if (i < 0) return alt;
    used.add(i);
    out.push(tiles[i]);
  }
  return used.size === tiles.length ? out.join(" ") : alt;
}

const o = (id: string, level: Level, sentence: string, hint: string, alt?: string[]): OrderItem => ({ id, level, sentence, hint, ...(alt ? { alt: alt.map((a) => asTiles(sentence, a)) } : {}) });

export const ORDER_MORE: OrderItem[] = [
  // beginner
  o("ox001", "beginner", "I live in Mysuru.", "Start with “I”, then the verb."),
  o("ox002", "beginner", "She is my best friend.", "She is + who she is to you."),
  o("ox003", "beginner", "My father is a farmer.", "Start with “My father”."),
  o("ox004", "beginner", "Ravi plays the guitar.", "Who → does what."),
  o("ox005", "beginner", "The canteen is very busy.", "“very” comes before “busy”."),
  o("ox006", "beginner", "I like masala dosa.", "I like + the food."),
  o("ox007", "beginner", "This is my new bag.", "“new” comes before “bag”."),
  o("ox008", "beginner", "Our college has a big library.", "Start with “Our college”."),
  o("ox009", "beginner", "He is a good student.", "a + good + student."),
  o("ox010", "beginner", "I want a glass of water.", "a glass of + what?"),
  o("ox011", "beginner", "Where is the bus stand?", "Question word first: “Where”."),
  o("ox012", "beginner", "Do you have a pen?", "A question: start with “Do”."),
  o("ox013", "beginner", "My mother makes tasty rotis.", "“tasty” comes before “rotis”."),
  o("ox014", "beginner", "What is your phone number?", "Question word first: “What”."),
  o("ox015", "beginner", "The tea is too hot.", "“too” comes before “hot”."),
  o("ox016", "beginner", "Is this seat free?", "A question: start with “Is”."),
  o("ox017", "beginner", "I have two younger sisters.", "two + younger + sisters."),
  o("ox018", "beginner", "Our teacher is very kind.", "Start with “Our teacher”."),
  o("ox019", "beginner", "How are you today?", "Start with “How”."),
  o("ox020", "beginner", "They are my classmates.", "Start with “They”."),
  o("ox021", "beginner", "She speaks Kannada very well.", "“very well” goes at the end."),
  o("ox022", "beginner", "Please open your books.", "A polite request starts with “Please”.", ["Open your books please."]),
  o("ox023", "beginner", "My bike is very old.", "Start with “My bike”."),
  o("ox024", "beginner", "Can you help me?", "A question: start with “Can”."),
  o("ox025", "beginner", "The bus is late again.", "“again” goes at the end.", ["Again the bus is late."]),
  o("ox026", "beginner", "I am in first year.", "I am in + which year."),
  o("ox027", "beginner", "He works in a hotel.", "Place words come after the verb."),
  o("ox028", "beginner", "We are going to Hampi.", "are going to + place."),
  o("ox029", "beginner", "That movie was very boring.", "Start with “That movie”."),
  o("ox030", "beginner", "My room is upstairs.", "Start with “My room”."),
  o("ox031", "beginner", "It is raining outside.", "Start with “It is”.", ["Outside it is raining."]),
  o("ox032", "beginner", "Your shirt is very nice.", "Start with “Your shirt”."),
  o("ox033", "beginner", "I need a new notebook.", "a + new + notebook."),
  o("ox034", "beginner", "Who is your class teacher?", "Question word first: “Who”."),
  o("ox035", "beginner", "The exam was very easy.", "Start with “The exam”."),
  o("ox036", "beginner", "My friend has a red scooter.", "The colour comes before the thing."),
  o("ox037", "beginner", "I drink coffee every day.", "“every day” goes at the end.", ["Every day I drink coffee."]),
  o("ox038", "beginner", "The lab is near the gate.", "Start with “The lab”."),
  o("ox039", "beginner", "Are you ready for class?", "A question: start with “Are”."),
  o("ox040", "beginner", "She is reading a newspaper.", "is + reading (-ing)."),
  // elementary
  o("ox041", "elementary", "My sister wants to become a doctor.", "wants + to + verb."),
  o("ox042", "elementary", "There is a bank near our college.", "Start with “There is”.", ["Near our college there is a bank."]),
  o("ox043", "elementary", "We had a test in English yesterday.", "The time word goes at the end.", ["Yesterday we had a test in English."]),
  o("ox044", "elementary", "I forgot my umbrella at home.", "I forgot + what + where."),
  o("ox045", "elementary", "How long does it take to reach Mysuru?", "Start with “How long”."),
  o("ox046", "elementary", "He has been absent for three days.", "has been + for + time.", ["For three days he has been absent."]),
  o("ox047", "elementary", "My parents want me to study engineering.", "want + me + to + verb."),
  o("ox048", "elementary", "The new canteen serves very good food.", "Start with “The new canteen”."),
  o("ox049", "elementary", "Which subject do you like the most?", "Start with “Which subject”."),
  o("ox050", "elementary", "I am going to buy a new phone.", "am going to + verb."),
  o("ox051", "elementary", "She was born in a small village.", "was born + in + place."),
  o("ox052", "elementary", "Can you tell me the time?", "Can you tell me + what?"),
  o("ox053", "elementary", "We should leave before it gets dark.", "Main part first, then “before …”.", ["Before it gets dark we should leave."]),
  o("ox054", "elementary", "My uncle runs a small shop in Hubballi.", "Who → does what → where.", ["In Hubballi my uncle runs a small shop."]),
  o("ox055", "elementary", "Do you know where Ravi lives?", "After “where”, use normal order: Ravi lives."),
  o("ox056", "elementary", "The bus was full, so I walked.", "Reason first, then “so …”."),
  o("ox057", "elementary", "I have never seen the sea.", "“never” sits between “have” and “seen”."),
  o("ox058", "elementary", "Our English teacher speaks very clearly.", "“very clearly” goes after the verb."),
  o("ox059", "elementary", "She is good at drawing pictures.", "good at + -ing."),
  o("ox060", "elementary", "My brother is preparing for the bank exam.", "is preparing for + what."),
  o("ox061", "elementary", "I am taller than my elder brother.", "taller + than + who."),
  o("ox062", "elementary", "What did you have for breakfast?", "What + did + you + verb."),
  o("ox063", "elementary", "The hostel food is not very tasty.", "“not” comes after “is”."),
  o("ox064", "elementary", "My cousin lives in the United States.", "Who → lives → where."),
  o("ox065", "elementary", "We are planning a trip to Coorg.", "a trip + to + place."),
  o("ox066", "elementary", "Why were you late for class today?", "Why + were + you."),
  o("ox067", "elementary", "I can't find my ID card anywhere.", "“anywhere” goes at the end."),
  o("ox068", "elementary", "Let's meet near the main gate.", "Start with “Let's”."),
  o("ox069", "elementary", "She bought a new dress for the festival.", "Who → bought what → for what.", ["For the festival she bought a new dress."]),
  o("ox070", "elementary", "The match was cancelled because of rain.", "Result first, then “because of …”.", ["Because of rain the match was cancelled."]),
  o("ox071", "elementary", "Would you like some more rice?", "A polite offer: “Would you like …”."),
  o("ox072", "elementary", "There are no buses after ten.", "Start with “There are”.", ["After ten there are no buses."]),
  o("ox073", "elementary", "He is the captain of our team.", "the captain + of + what."),
  o("ox074", "elementary", "I don't understand this chapter at all.", "“at all” goes at the end."),
  o("ox075", "elementary", "My grandmother tells us interesting stories.", "tells + us + what."),
  o("ox076", "elementary", "How much does this book cost?", "Start with “How much”."),
  o("ox077", "elementary", "Our principal gave a short speech.", "a + short + speech."),
  o("ox078", "elementary", "I need to recharge my phone.", "need + to + verb."),
  o("ox079", "elementary", "The exam starts at half past nine.", "at + the time."),
  o("ox080", "elementary", "She has lived in Dharwad since 2015.", "has lived + where + since when.", ["Since 2015 she has lived in Dharwad."]),
  // intermediate
  o("ox081", "intermediate", "I have been waiting for the bus since seven.", "have been + -ing + since + time.", ["Since seven I have been waiting for the bus.", "I have been waiting since seven for the bus."]),
  o("ox082", "intermediate", "If you need help, you can call me anytime.", "Start with the “If” part."),
  o("ox083", "intermediate", "She asked me where I had kept her book.", "After “where”, use normal order: I had kept."),
  o("ox084", "intermediate", "All the assignments must be submitted by next Friday.", "Passive: must be + past participle."),
  o("ox085", "intermediate", "My father, who is a teacher, loves reading.", "The “who” part sits inside commas."),
  o("ox086", "intermediate", "I would like to apply for the scholarship.", "would like + to + apply for."),
  o("ox087", "intermediate", "We were so tired that we slept early.", "so + adjective + that …"),
  o("ox088", "intermediate", "He has not finished his project report yet.", "“yet” goes at the end."),
  o("ox089", "intermediate", "Could you please tell me how to reach the station?", "Start with “Could you please”."),
  o("ox090", "intermediate", "The college bus was late because of heavy traffic.", "Result first, then “because of …”.", ["Because of heavy traffic the college bus was late."]),
  o("ox091", "intermediate", "I am thinking of joining a spoken English class.", "thinking of + -ing."),
  o("ox092", "intermediate", "She is the girl who won the debate competition.", "the girl + who + did what."),
  o("ox093", "intermediate", "We need to finish this before the guests arrive.", "Main part first, then “before …”.", ["Before the guests arrive we need to finish this."]),
  o("ox094", "intermediate", "My friends and I are going to watch a movie.", "Polite order: others first, then “I”."),
  o("ox095", "intermediate", "He said that he would call me later.", "Reported speech: said that + would."),
  o("ox096", "intermediate", "It was the first time I had travelled by plane.", "It was the first time + I had …"),
  o("ox097", "intermediate", "I have been learning to drive for two months.", "have been + -ing + for + time.", ["For two months I have been learning to drive."]),
  o("ox098", "intermediate", "You should not use your phone during the exam.", "should not + verb.", ["During the exam you should not use your phone."]),
  o("ox099", "intermediate", "Do you mind if I open the window?", "Do you mind + if …"),
  o("ox100", "intermediate", "The teacher made us rewrite the whole essay.", "made + us + base verb."),
  o("ox101", "intermediate", "Neither my brother nor I could solve the problem.", "Neither … nor …", ["Neither I nor my brother could solve the problem."]),
  o("ox102", "intermediate", "I am not sure whether he will come tomorrow.", "not sure + whether …"),
  o("ox103", "intermediate", "The book that you gave me was really useful.", "The book + that you gave me + was …"),
  o("ox104", "intermediate", "She has already paid the fees for this semester.", "“already” sits between “has” and “paid”.", ["She has paid the fees for this semester already."]),
  o("ox105", "intermediate", "Instead of watching TV, we went for a walk.", "Start with “Instead of”."),
  o("ox106", "intermediate", "I was having dinner when the lights went off.", "Longer action first, then “when …”.", ["When the lights went off I was having dinner."]),
  o("ox107", "intermediate", "It is important to drink enough water every day.", "It is important + to + verb."),
  o("ox108", "intermediate", "We will go to the temple if it doesn't rain.", "Main part first, then “if …”.", ["If it doesn't rain we will go to the temple."]),
  o("ox109", "intermediate", "My brother is better at maths than I am.", "better at + subject + than …", ["My brother is better than I am at maths."]),
  o("ox110", "intermediate", "Have you ever been to the Mysuru Palace?", "Have + you + ever + been."),
  o("ox111", "intermediate", "The doctor advised me to rest for a week.", "advised + me + to + verb."),
  o("ox112", "intermediate", "She was too nervous to speak in front of everyone.", "too + adjective + to + verb."),
  o("ox113", "intermediate", "I wonder why the results have not been announced.", "After “why”, use normal order."),
  o("ox114", "intermediate", "Our team practised hard, but we still lost.", "“still” comes before “lost”."),
  o("ox115", "intermediate", "He is used to studying late at night.", "be used to + -ing."),
  o("ox116", "intermediate", "You had better finish your homework before dinner.", "had better + base verb.", ["Before dinner you had better finish your homework."]),
  o("ox117", "intermediate", "The professor explained the topic with simple examples.", "explained + what + with what."),
  o("ox118", "intermediate", "We have known each other since primary school.", "have known + each other.", ["Since primary school we have known each other."]),
  o("ox119", "intermediate", "I can't afford to buy such an expensive phone.", "such + an + adjective + noun."),
  o("ox120", "intermediate", "They are building a new metro line in Bengaluru.", "Who → is doing what → where.", ["In Bengaluru they are building a new metro line."]),
  // advanced
  o("ox121", "advanced", "Although the exam was difficult, most students managed to pass.", "Start with “Although”."),
  o("ox122", "advanced", "Had we left earlier, we would not have missed the train.", "Starts with “Had” (no “if”)."),
  o("ox123", "advanced", "The scholarship is given to students who score above ninety percent.", "students + who + do what."),
  o("ox124", "advanced", "I would have helped you if you had asked me.", "would have + past participle, then “if …”.", ["If you had asked me I would have helped you."]),
  o("ox125", "advanced", "Not only is he a good singer, but he also plays the flute.", "Not only + is + he …"),
  o("ox126", "advanced", "The manager wants the report to be submitted by tomorrow morning.", "wants + the report + to be + past participle."),
  o("ox127", "advanced", "It was only after the lecture that I understood the concept.", "It was only after … that …"),
  o("ox128", "advanced", "Whatever you decide, my family and I will support you.", "Start with “Whatever”."),
  o("ox129", "advanced", "She speaks English so fluently that people think she studied abroad.", "so + adverb + that …"),
  o("ox130", "advanced", "Hardly had the class started when the fire alarm went off.", "Hardly + had + subject … when …"),
  o("ox131", "advanced", "The students who attended the workshop received a certificate of participation.", "The “who” part comes right after “The students”."),
  o("ox132", "advanced", "I am writing to inform you that I will be absent tomorrow.", "I am writing to + verb.", ["I am writing to inform you that tomorrow I will be absent."]),
  o("ox133", "advanced", "Were it not for my parents, I would never have studied engineering.", "Starts with “Were it not for”."),
  o("ox134", "advanced", "The village where my grandparents live has no proper hospital.", "The village + where … + has …"),
  o("ox135", "advanced", "Unless the government acts quickly, the water shortage will get worse.", "Start with “Unless”."),
  o("ox136", "advanced", "Despite studying for weeks, he could not clear the entrance exam.", "Despite + -ing."),
  o("ox137", "advanced", "The interviewer asked me why I wanted to work for their company.", "After “why”, use normal order: I wanted."),
  o("ox138", "advanced", "Rarely have I met someone as hardworking as my roommate.", "Rarely + have + I …"),
  o("ox139", "advanced", "Only when you face failure do you understand the value of hard work.", "Only when … + do + you …"),
  o("ox140", "advanced", "She regretted not having taken the job offer from Bengaluru.", "regretted + not having + past participle."),
  o("ox141", "advanced", "By the time we reached the stadium, the match had already started.", "Start with “By the time”."),
  o("ox142", "advanced", "The lecturer insisted that every student submit the assignment on time.", "insisted that + subject + base verb."),
  o("ox143", "advanced", "Having finished my project, I finally had time to relax.", "Start with “Having finished”."),
  o("ox144", "advanced", "What surprised me most was how friendly the seniors were.", "What … was + how …", ["What most surprised me was how friendly the seniors were."]),
  o("ox145", "advanced", "I would rather stay in the hostel than travel home every weekend.", "would rather A than B."),
  o("ox146", "advanced", "If I had known about the strike, I would have stayed at home.", "If + had + past participle, would have …"),
  o("ox147", "advanced", "The festival attracts thousands of tourists from all over the world.", "thousands of + what + from where."),
  o("ox148", "advanced", "It is not what you say but how you say it that matters.", "It is not … but … that matters."),
  o("ox149", "advanced", "He was so engrossed in his book that he missed his stop.", "so + adjective + that …"),
  o("ox150", "advanced", "Our professor encouraged us to think critically instead of memorising answers.", "encouraged + us + to + verb."),
  o("ox151", "advanced", "Little did I know that this small decision would change my life.", "Little + did + I + know."),
  o("ox152", "advanced", "Should you need any further information, please feel free to contact me.", "Starts with “Should” (no “if”)."),
  o("ox153", "advanced", "Many students find it difficult to speak English in front of others.", "find it + adjective + to + verb."),
  o("ox154", "advanced", "She has been working as a nurse for almost ten years.", "has been + -ing + for + time.", ["For almost ten years she has been working as a nurse."]),
  o("ox155", "advanced", "The bridge that was built last year has already developed cracks.", "The bridge + that … + has …"),
  o("ox156", "advanced", "No matter how busy you are, you should make time for your family.", "Start with “No matter how”."),
  o("ox157", "advanced", "Students are not allowed to use mobile phones inside the examination hall.", "Passive: are not allowed + to + verb.", ["Inside the examination hall students are not allowed to use mobile phones."]),
  o("ox158", "advanced", "I was wondering if you could help me with my resume.", "A polite request: I was wondering if …"),
  o("ox159", "advanced", "Such was the noise in the canteen that we could hardly hear each other.", "Such + was + the noise … that …"),
  o("ox160", "advanced", "The reason I chose this college is that it has excellent teachers.", "The reason … is that …"),
];
