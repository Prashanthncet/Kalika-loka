"use client";
/**
 * Shared building blocks for the landing page: motion helpers, the live conversation demo, the seven
 * game mock-ups, the chat-style FAQ, the theme switch and the drifting wave footer edge.
 * The desktop (Desktop.tsx) and phone (Mobile.tsx) layouts are both composed from these.
 */
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import s from "./landing.module.css";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ facts (checked against the code) */

/** Seed data: 10 base + 6 communication + 14 India role-plays; 48 minimal pairs in 8 sound groups; 7 games. */
export const FACTS = { roleplays: 30, india: 14, pairs: 48, soundGroups: 8, games: 7, gameItems: 1200 };

export const FEATURES = [
  { key: "talk", title: "Talk", kn: "ಮಾತನಾಡಿ", text: "A voice conversation with one gentle correction per turn and a short review at the end: pace, filler words, new words.", href: "/talk" },
  { key: "path", title: "My path", kn: "ನನ್ನ ಹಾದಿ", text: "A 12-minute adaptive level test (A1 to C1), then a week-by-week plan built around your goal.", href: "/path" },
  { key: "pronounce", title: "Pronounce", kn: "ಉಚ್ಚಾರಣೆ", text: "48 minimal pairs for the sounds Kannada speakers mix up, with tips in Kannada and dictation.", href: "/pronounce" },
  { key: "write", title: "Write", kn: "ಬರೆಯಿರಿ", text: "A coach that never writes for you. It reads your draft and gives one next step per round.", href: "/write" },
  { key: "classroom", title: "AI Classroom", kn: "ತರಗತಿ", text: "Ms. Kavya teaches any topic scene by scene, while Arjun and Meera ask what you were too shy to ask.", href: "/classroom" },
  { key: "library", title: "Library", kn: "ಗ್ರಂಥಾಲಯ", text: "Upload your notes or a PDF and ask questions with cited sources, chapters and quizzes.", href: "/library" },
  { key: "mistakes", title: "Mistake book", kn: "ತಪ್ಪುಗಳ ಪುಸ್ತಕ", text: "Every correction comes back after 1, 3, 7, 14 and 30 days, until you get it right.", href: "/mistakes" },
] as const;

export type GameId = "detective" | "order" | "pairs" | "gap" | "spell" | "sprint" | "polite";
export const GAMES: { id: GameId; title: [string, string]; blurb: string; items: string }[] = [
  { id: "detective", title: ["Error", "Detective"], blurb: "Spot the one mistake, then fix it.", items: "200 sentences" },
  { id: "order", title: ["Sentence", "Order"], blurb: "Put the word tiles in the right order.", items: "200 sentences" },
  { id: "pairs", title: ["Vocabulary", "Pairs"], blurb: "Match each word with its meaning.", items: "your own words" },
  { id: "gap", title: ["Fill the", "Gap"], blurb: "Choose the word that fits the sentence.", items: "200+ gaps" },
  { id: "spell", title: ["Spell", "Bee"], blurb: "Hear the word, then type its spelling.", items: "200+ words" },
  { id: "sprint", title: ["Word", "Sprint"], blurb: "Synonym or opposite? Answer fast.", items: "250 pairs" },
  { id: "polite", title: ["Say It", "Right"], blurb: "Pick the most natural, polite thing to say.", items: "150+ moments" },
];

export const FAQ: [string, string][] = [
  ["Is it free?", "Yes. Open the app and start talking. There is nothing to buy and no plan to pick."],
  ["Do I need an account?", "No. Your progress is saved the moment you start. You can export it or delete it any time from Profile."],
  ["Does it work without internet?", "Yes. The tutor is a language model that runs on the computer itself through Ollama. No API key, no cloud, nothing leaves the machine."],
  ["Does it understand Kannada?", "Yes. Translate Kannada ⇄ English, and get Kannada hints and tips while you practise. English stays the main language, so you keep improving."],
  ["Will it grade my accent?", "No. Pronounce compares the words it heard with the words you meant and explains the sound. It says plainly that this is not an accent score."],
  ["Who is it for?", "College students and job seekers who understand English but freeze when they have to speak it: in class, in interviews, at placements and in daily life."],
];

/* ------------------------------------------------------------------ motion helpers */

/** Fades and lifts its children into place the first time they scroll into view. */
export function In({ children, delay = 0, y = 28, className, style }: { children: ReactNode; delay?: number; y?: number; className?: string; style?: CSSProperties }) {
  return (
    <motion.div className={className} style={style} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-70px" }} transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export function Count({ to, suffix = "", className }: { to: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const c = animate(0, to, { duration: 1.6, ease: EASE, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [seen, to]);
  return (
    <span ref={ref} className={className}>
      {v.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

/** Numbered section eyebrow: "02 —— Games". */
export function Eyebrow({ n, children, light }: { n?: string; children: ReactNode; light?: boolean }) {
  return (
    <div className={cx(s.eyebrow, light && s.eyebrowLight)}>
      {n && <span className={s.eyebrowN}>{n}</span>}
      {n && <span className={s.eyebrowRule} />}
      <span>{children}</span>
    </div>
  );
}

/** Runs `tick` every `ms` while the element is on screen (hidden trees never tick). */
export function useLoop(ms: number, steps: number) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-40px" });
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => setI((x) => (x + 1) % steps), ms);
    return () => clearTimeout(t);
  }, [i, seen, ms, steps]);
  return { ref, i, setI };
}

export const Avatar = ({ l, c, size = 38 }: { l: string; c: string; size?: number }) => (
  <span className={s.avatar} style={{ background: c, width: size, height: size, fontSize: size * 0.42 }}>
    {l}
  </span>
);

/* ------------------------------------------------------------------ theme switch */

export function ThemeSwitch({ className }: { className?: string }) {
  const { mode, systemMode, setMode } = useColorScheme();
  const ready = mode !== undefined; // MUI leaves `mode` undefined until the client knows the stored choice
  const dark = (mode === "system" ? systemMode : mode) === "dark";
  return (
    <button type="button" className={cx(s.iconBtn, className)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setMode(dark ? "light" : "dark")}>
      {ready && (dark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />)}
    </button>
  );
}

/* ------------------------------------------------------------------ live conversation demo */

const SCRIPT = ["tutor", "speaking", "me", "fix", "typing", "reply"] as const;
const WAIT = [1600, 1900, 1400, 2800, 1300, 3800];

export function Conversation({ compact }: { compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-40px" });
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => setK((x) => (x + 1) % SCRIPT.length), WAIT[k]);
    return () => clearTimeout(t);
  }, [k, seen]);
  const at = (name: (typeof SCRIPT)[number]) => k >= SCRIPT.indexOf(name);
  const pop = { initial: { opacity: 0, y: 14, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0 }, transition: { duration: 0.5, ease: EASE } };
  return (
    <div ref={ref} className={cx(s.phone, compact && s.phoneCompact)} role="img" aria-label="Example: the learner says 'Yesterday I go to Mysuru', the tutor gently corrects it to 'went' with a Kannada hint, then keeps the conversation going.">
      <div className={s.phoneTop}>
        <Avatar l="A" c="#b45f2b" />
        <div>
          <div className={s.phoneName}>Ms. Kavya</div>
          <div className={s.phoneSub}>Your English tutor · on this computer</div>
        </div>
        <span className={s.live}>
          <i /> LIVE
        </span>
      </div>
      <div className={s.thread}>
        <AnimatePresence mode="popLayout">
          {at("tutor") && (
            <motion.div key="t1" layout {...pop} className={cx(s.bubble, s.tutor)}>
              Tell me about your weekend. What did you do?
            </motion.div>
          )}
          {k === 1 && (
            <motion.div key="eq" layout {...pop} className={cx(s.bubble, s.me)}>
              <span className={s.eq} aria-hidden>
                {Array.from({ length: 18 }, (_, n) => (
                  <span key={n} style={{ animationDelay: `${(n % 6) * -0.13}s` }} />
                ))}
              </span>
            </motion.div>
          )}
          {at("me") && (
            <motion.div key="me" layout {...pop} className={cx(s.bubble, s.me)}>
              Yesterday I go to Mysuru with my friends.
            </motion.div>
          )}
          {at("fix") && (
            <motion.div key="fix" layout {...pop} className={s.fix}>
              <div className={s.fixTag}>ONE GENTLE FIX</div>
              Yesterday I <span className={s.strike}>go</span> <span className={s.good}>went</span> to Mysuru.
              <div className={s.fixKn} lang="kn">
                ಹಿಂದಿನ ಕಾಲ → went (past tense)
              </div>
            </motion.div>
          )}
          {k === 4 && (
            <motion.div key="typing" layout {...pop} className={cx(s.bubble, s.tutor, s.typing)}>
              <i />
              <i />
              <i />
            </motion.div>
          )}
          {at("reply") && (
            <motion.div key="reply" layout {...pop} className={cx(s.bubble, s.tutor)}>
              Lovely! What did you see there, the palace?
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ game mock-ups (UI, not pictures) */

const ORDER_WORDS = ["I", "have", "been", "to", "Hampi"];
const ORDER_SHUF = [3, 0, 4, 2, 1];

function OrderMock() {
  const { ref, i } = useLoop(2200, 2);
  const seq = i === 0 ? ORDER_SHUF : [0, 1, 2, 3, 4];
  return (
    <div ref={ref} className={s.tiles}>
      {seq.map((w) => (
        <motion.span layout key={w} className={cx(s.tile, i === 1 && s.tileOk)} transition={{ type: "spring", stiffness: 320, damping: 26 }}>
          {ORDER_WORDS[w]}
        </motion.span>
      ))}
    </div>
  );
}

function SpellMock() {
  const word = "NECESSARY";
  const { ref, i } = useLoop(260, word.length + 7);
  return (
    <div ref={ref} className={s.spell}>
      <span className={s.spellPlay} aria-hidden>
        <VolumeUpRounded fontSize="small" />
      </span>
      <span className={s.spellBoxes}>
        {word.split("").map((c, n) => (
          <span key={n} className={cx(s.spellBox, n < i && s.spellOn)}>
            {n < i ? c : ""}
          </span>
        ))}
      </span>
    </div>
  );
}

function SprintMock() {
  const pairs = [
    ["happy", "glad", 0],
    ["ancient", "modern", 1],
    ["brave", "bold", 0],
  ] as const;
  const { ref, i } = useLoop(1800, pairs.length);
  const [a, b, ans] = pairs[i];
  return (
    <div ref={ref} className={s.sprint}>
      <div className={s.sprintWords}>
        <b>{a}</b> <span>·</span> <b>{b}</b>
      </div>
      <div className={s.sprintBtns}>
        <span className={cx(s.opt, ans === 0 && s.optOk)}>Synonym</span>
        <span className={cx(s.opt, ans === 1 && s.optOk)}>Opposite</span>
      </div>
      <span className={s.sprintTimer} key={i} />
    </div>
  );
}

function PairsMock() {
  const { ref, i } = useLoop(1500, 3);
  const L = ["brave", "polite", "quick"];
  const R = ["fast", "not afraid", "well-mannered"];
  const match = [1, 2, 0];
  return (
    <div ref={ref} className={s.pairs}>
      <div>
        {L.map((w, n) => (
          <span key={w} className={cx(s.pairChip, n === i && s.pairOn)}>
            {w}
          </span>
        ))}
      </div>
      <div>
        {R.map((w, n) => (
          <span key={w} className={cx(s.pairChip, s.pairR, n === match[i] && s.pairOn)}>
            {w}
          </span>
        ))}
      </div>
    </div>
  );
}

export function GameMock({ id }: { id: GameId }) {
  switch (id) {
    case "detective":
      return (
        <div className={s.mockSentence}>
          She <span className={s.mockWrong}>don&apos;t</span> <span className={s.mockRight}>doesn&apos;t</span> like coffee.
        </div>
      );
    case "order":
      return <OrderMock />;
    case "pairs":
      return <PairsMock />;
    case "gap":
      return (
        <div>
          <div className={s.mockSentence}>
            Could you <span className={s.gapSlot}>tell</span> me the way to the station?
          </div>
          <div className={s.sprintBtns}>
            <span className={cx(s.opt, s.optOk)}>tell</span>
            <span className={s.opt}>say</span>
            <span className={s.opt}>speak</span>
          </div>
        </div>
      );
    case "spell":
      return <SpellMock />;
    case "sprint":
      return <SprintMock />;
    case "polite":
      return (
        <div className={s.polite}>
          <small>At the bank counter</small>
          <span className={cx(s.politeOpt, s.politeNo)}>Give me the form.</span>
          <span className={cx(s.politeOpt, s.politeYes)}>Could I have a deposit form, please?</span>
        </div>
      );
  }
}

/* ------------------------------------------------------------------ chat-style FAQ */

type Msg = { id: number; me: boolean; text: string; time: string };
const clock = () => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export function FaqChat({ compact }: { compact?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, me: false, text: "Namaskara! 👋 I'm Kavya from Akshara Loka. Tap a question below and I'll answer.", time: "" }]);
  const [typing, setTyping] = useState(false);
  const [asked, setAsked] = useState<number[]>([]);
  const body = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);
  function ask(n: number) {
    if (typing) return;
    const [q, a] = FAQ[n];
    setAsked((x) => [...x, n]);
    setMsgs((m) => [...m, { id: m.length, me: true, text: q, time: clock() }]);
    setTyping(true);
    timer.current = setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { id: m.length, me: false, text: a, time: clock() }]);
    }, 1100);
  }
  const left = FAQ.map((_, n) => n).filter((n) => !asked.includes(n));
  return (
    <div className={cx(s.wa, compact && s.waCompact)}>
      <div className={s.waHead}>
        <Avatar l="K" c="#b45f2b" size={40} />
        <div>
          <b>Kavya · Akshara Loka</b>
          <small>{typing ? "typing…" : "online"}</small>
        </div>
      </div>
      <div className={s.waBody} ref={body} aria-live="polite">
        <div className={s.waDay}>TODAY</div>
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div key={m.id} className={cx(s.waMsg, m.me ? s.waOut : s.waIn)} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: EASE }}>
              {m.text}
              <span className={s.waTime}>
                {m.time}
                {m.me && <span className={s.waTicks}>✓✓</span>}
              </span>
            </motion.div>
          ))}
          {typing && (
            <motion.div key="typing" className={cx(s.waMsg, s.waIn, s.waTyping)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <i />
              <i />
              <i />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className={s.waChips}>
        {left.length === 0 ? (
          <button type="button" className={s.waChip} onClick={() => setAsked([])}>
            ↺ Ask again
          </button>
        ) : (
          left.map((n) => (
            <button type="button" key={n} className={s.waChip} onClick={() => ask(n)} disabled={typing}>
              {FAQ[n][0]}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ waves */

// Four wave periods across 1440 units; the SVG is 200% wide and slides -50%, so the loop is seamless.
const WAVE_BACK = "M0 38 C 59 12, 121 12, 180 38 S 301 64, 360 38 S 481 12, 540 38 S 661 64, 720 38 S 841 12, 900 38 S 1021 64, 1080 38 S 1201 12, 1260 38 S 1381 64, 1440 38 V 80 H 0 Z";
const WAVE_MID = "M0 44 C 59 24, 121 24, 180 44 S 301 64, 360 44 S 481 24, 540 44 S 661 64, 720 44 S 841 24, 900 44 S 1021 64, 1080 44 S 1201 24, 1260 44 S 1381 64, 1440 44 V 80 H 0 Z";
const WAVE_FRONT = "M0 52 C 59 30, 121 30, 180 52 S 301 74, 360 52 S 481 30, 540 52 S 661 74, 720 52 S 841 30, 900 52 S 1021 74, 1080 52 S 1201 30, 1260 52 S 1381 74, 1440 52 V 80 H 0 Z";

/** Three drifting wave layers that sit on top of the footer band. */
export function Waves() {
  return (
    <div aria-hidden className={s.waveBox}>
      <svg className={cx(s.wave, s.waveBack)} viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d={WAVE_BACK} />
      </svg>
      <svg className={cx(s.wave, s.waveMid)} viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d={WAVE_MID} />
      </svg>
      <svg className={cx(s.wave, s.waveFront)} viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d={WAVE_FRONT} />
      </svg>
    </div>
  );
}
