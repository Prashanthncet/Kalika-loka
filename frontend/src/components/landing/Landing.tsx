"use client";
import Link from "next/link";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./landing.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/** Fades and lifts its children into place the first time they scroll into view. */
function In({ children, delay = 0, y = 34, className, style }: { children: ReactNode; delay?: number; y?: number; className?: string; style?: CSSProperties }) {
  return (
    <motion.div className={className} style={style} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.9, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** Headline whose words rise out of a mask one after another. */
function Rise({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  return (
    <motion.span className={s.line} initial="hide" whileInView="show" viewport={{ once: true }}>
      {text.split(" ").map((w, i) => (
        <motion.span key={i} className={cx(s.word, className)} variants={{ hide: { y: "110%" }, show: { y: 0 } }} transition={{ duration: 1, delay: delay + i * 0.08, ease: EASE }}>
          {w}&nbsp;
        </motion.span>
      ))}
    </motion.span>
  );
}

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const c = animate(0, to, { duration: 1.8, ease: EASE, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [seen, to]);
  return (
    <span ref={ref}>
      {v}
      {suffix}
    </span>
  );
}

/** Card that tilts toward the pointer. */
function Tilt({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const rx = useSpring(0, { stiffness: 200, damping: 20 });
  const ry = useSpring(0, { stiffness: 200, damping: 20 });
  return (
    <motion.article
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 7);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * 7);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.article>
  );
}

const Av = ({ l, c, size = 38 }: { l: string; c: string; size?: number }) => (
  <span className={s.avatar} style={{ background: c, width: size, height: size, fontSize: size * 0.4 }}>
    {l}
  </span>
);

/* ---------------- nav ---------------- */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cx(s.nav, scrolled && s.navScrolled)}>
      <div className={cx(s.wrap, s.navInner)}>
        <a href="#top" className={s.brand} aria-label="Kalika Loka, back to top">
          <span className={s.tile}>K</span>
          <span className={s.brandName}>
            Kalika <span className={s.accent}>Loka</span>
          </span>
        </a>
        <nav className={s.links} aria-label="Sections">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#classroom">Classroom</a>
          <a href="#faq">FAQ</a>
        </nav>
        <Link href="/dashboard" className={cx(s.btn, s.btnSmall, s.dark, s.navCta)}>
          Open the app <span className={s.arrow}>→</span>
        </Link>
      </div>
    </header>
  );
}

/* ---------------- hero ---------------- */
const SCRIPT = ["tutor", "speaking", "me", "fix", "typing", "reply"] as const;

function Conversation() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const wait = [1600, 1900, 1400, 2600, 1300, 3600][step];
    const t = setTimeout(() => setStep((x) => (x + 1) % SCRIPT.length), wait);
    return () => clearTimeout(t);
  }, [step]);
  const at = (name: (typeof SCRIPT)[number]) => step >= SCRIPT.indexOf(name);
  const pop = { initial: { opacity: 0, y: 14, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0 }, transition: { duration: 0.5, ease: EASE } };
  return (
    <div className={s.phone} aria-label="Example conversation with the tutor" role="img">
      <div className={s.phoneTop}>
        <Av l="K" c="#b45f2b" />
        <div>
          <div style={{ fontWeight: 700 }}>Ms. Kavya</div>
          <div style={{ fontSize: 12, opacity: 0.6 }}>Your English tutor</div>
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
          {step === 1 && (
            <motion.div key="eq" layout {...pop} className={cx(s.bubble, s.me)}>
              <span className={s.eq} aria-hidden>
                {Array.from({ length: 18 }, (_, i) => (
                  <span key={i} style={{ animationDelay: `${(i % 6) * -0.13}s` }} />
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
              <div className={s.kn} style={{ fontSize: 13, color: "#7a6a5c", marginTop: 4 }}>
                ಹಿಂದಿನ ಕಾಲ → went (past tense)
              </div>
            </motion.div>
          )}
          {step === 4 && (
            <motion.div key="typing" layout {...pop} className={cx(s.bubble, s.tutor, s.typing)}>
              <i />
              <i />
              <i />
            </motion.div>
          )}
          {at("reply") && (
            <motion.div key="reply" layout {...pop} className={cx(s.bubble, s.tutor)}>
              Lovely! What did you see in Mysuru, the palace?
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-8, 8]), { stiffness: 120, damping: 18 });
  const lx = useSpring(useTransform(px, [-0.5, 0.5], [-30, 30]), { stiffness: 80, damping: 20 });
  const ly = useSpring(useTransform(py, [-0.5, 0.5], [-20, 20]), { stiffness: 80, damping: 20 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, 0.2]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, -80]);

  return (
    <section
      id="top"
      ref={ref}
      className={s.hero}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        px.set(x - 0.5);
        py.set(y - 0.5);
        e.currentTarget.style.setProperty("--mx", `${x * 100}%`);
        e.currentTarget.style.setProperty("--my", `${y * 100}%`);
      }}
    >
      <div className={s.spot} />
      <motion.div aria-hidden style={{ x: lx, y: ly, position: "absolute", inset: 0, pointerEvents: "none" }}>
        <span className={s.floatKn} style={{ top: "6%", left: "3%", fontSize: 140 }}>ಕ</span>
        <span className={s.floatKn} style={{ top: "58%", left: "40%", fontSize: 110, animationDelay: "-4s" }}>ಲಿ</span>
        <span className={s.floatKn} style={{ top: "4%", right: "4%", fontSize: 120, animationDelay: "-8s" }}>ಕಾ</span>
        <span className={s.floatKn} style={{ bottom: "0%", left: "12%", fontSize: 90, animationDelay: "-2s" }}>ಅ</span>
      </motion.div>

      <div className={cx(s.wrap, s.heroGrid)}>
        <motion.div style={{ opacity: fade, y: lift }}>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <span className={s.chip}>
              <span className={s.pulse} /> Free · no sign-up · start in seconds
            </span>
          </motion.div>
          <h1 className={s.h1}>
            <Rise text="Speak English" delay={0.1} />
            <span className={s.line}>
              <motion.span className={s.word} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.3, ease: EASE }}>
                without&nbsp;the&nbsp;
              </motion.span>
              <motion.span className={cx(s.word, s.underlineWrap)} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.42, ease: EASE }}>
                <span className={s.accent}>fear.</span>
                <svg className={s.underline} viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden>
                  <motion.path d="M3 14 C 50 4, 110 4, 197 11" fill="none" stroke="#e29358" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: 1.2, ease: EASE }} />
                </svg>
              </motion.span>
            </span>
          </h1>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.7, ease: EASE }}>
            <div className={s.heroKn} lang="kn">
              ಭಯವಿಲ್ಲದೆ ಇಂಗ್ಲಿಷ್ ಮಾತನಾಡಿ.
            </div>
            <p className={s.lead}>
              Kalika Loka is a voice-first English tutor for Kannada-speaking students. Talk out loud, get <b>one gentle correction</b> at a time, and watch your mistakes come back
              until they are gone.
            </p>
            <div className={s.ctas}>
              <Link href="/dashboard" className={cx(s.btn, s.primary)}>
                Start talking, free <span className={s.arrow}>→</span>
              </Link>
              <a href="#how" className={cx(s.btn, s.ghost)}>
                See how it works
              </a>
            </div>
            <div className={s.trust}>
              <span>
                <i /> AI classroom
              </span>
              <span>
                <i /> Kannada hints
              </span>
              <span>
                <i /> 30 role-plays
              </span>
              <span>
                <i /> A1 → C1 path
              </span>
            </div>
          </motion.div>
        </motion.div>

        <motion.div className={s.stage} initial={{ opacity: 0, y: 60, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 1.2, delay: 0.35, ease: EASE }}>
          <motion.div style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}>
            <Conversation />
          </motion.div>
          <div className={cx(s.float, s.f1)}>
            🔥
            <div>
              5-day streak
              <small>keep it going</small>
            </div>
          </div>
          <div className={cx(s.float, s.f2)}>
            <span style={{ color: "#4f7a5a" }}>▲</span>
            <div>
              A2 → B1
              <small>level test</small>
            </div>
          </div>
          <div className={cx(s.float, s.f3)}>
            <span style={{ color: "#b45f2b" }}>+12 XP</span>
            <div>
              <small>talk session</small>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- banner ---------------- */
const GOALS = [
  ["Speak up in class.", "ತರಗತಿಯಲ್ಲಿ ಧೈರ್ಯವಾಗಿ ಮಾತನಾಡಿ."],
  ["Crack the interview.", "ಸಂದರ್ಶನದಲ್ಲಿ ಗೆಲ್ಲಿ."],
  ["Clear your placements.", "ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ನಲ್ಲಿ ಯಶಸ್ಸು ಪಡೆಯಿರಿ."],
  ["Talk to anyone.", "ಯಾರೊಂದಿಗೂ ಮಾತನಾಡಿ."],
];

function Banner() {
  const [g, setG] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setG((x) => (x + 1) % GOALS.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <section style={{ paddingBottom: "clamp(60px, 8vw, 110px)" }}>
      <In className={s.wrap}>
        <div className={s.goal}>
          <div className={s.goalEyebrow}>TEN MINUTES A DAY, AND YOU WILL</div>
          <div className={s.goalLine}>
            <AnimatePresence mode="wait">
              <motion.div key={g} initial={{ opacity: 0, y: 30, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -30, filter: "blur(8px)" }} transition={{ duration: 0.6, ease: EASE }}>
                {GOALS[g][0].split(" ").slice(0, -1).join(" ")} <span className={s.accent} style={{ color: "#e29358" }}>{GOALS[g][0].split(" ").slice(-1)}</span>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className={s.goalKn} lang="kn">
            <AnimatePresence mode="wait">
              <motion.div key={g} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
                {GOALS[g][1]}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className={s.goalWave} aria-hidden>
            {Array.from({ length: 56 }, (_, i) => (
              <span key={i} style={{ animationDelay: `${-((i * 53) % 13) / 10}s`, opacity: 1 - Math.abs(i - 27.5) / 34 }} />
            ))}
          </div>
        </div>
      </In>
    </section>
  );
}

/* ---------------- marquee ---------------- */
const PHRASES: [string, boolean][] = [
  ["Could you repeat that, please?", false],
  ["ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ", true],
  ["I'd like to apply for this role.", false],
  ["One of my strengths is…", false],
  ["ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ", true],
  ["How much is the auto fare?", false],
  ["Let me think for a second.", false],
  ["ಸ್ವಲ್ಪ ನಿಧಾನವಾಗಿ ಮಾತನಾಡಿ", true],
];

function Marquee() {
  const row = (rev: boolean) => (
    <div className={cx(s.track, rev && s.trackRev)} aria-hidden>
      {[...PHRASES, ...PHRASES].map(([t, kn], i) => (
        <span key={i} className={kn ? s.knm : undefined}>
          {t} <b>✦</b>
        </span>
      ))}
    </div>
  );
  return (
    <div className={s.marquee}>
      {row(false)}
      {row(true)}
    </div>
  );
}

/* ---------------- how it works ---------------- */
function How() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "center 45%"] });
  const len = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const steps = [
    ["Speak", "Say it out loud, or type it. Your browser listens and the tutor replies in a calm voice, with Kannada hints when you need them."],
    ["Get one fix", "Not a red page. One correction per turn, the one that matters most, with a short reason and a better way to say it."],
    ["It comes back", "Every correction goes into your Mistake book and returns after 1, 3, 7, 14 and 30 days, until you get it right."],
  ];
  return (
    <section id="how" className={s.section}>
      <div className={s.wrap}>
        <In>
          <div className={s.eyebrow}>How it works</div>
          <h2 className={s.h2}>
            Three steps, <span className={s.accent}>every day.</span>
          </h2>
          <p className={s.lead}>Short, regular practice beats long lectures. Ten minutes of talking a day is enough to feel the difference within weeks.</p>
        </In>
        <div className={s.steps} ref={ref}>
          <svg className={s.stepLine} viewBox="0 0 1000 4" preserveAspectRatio="none" aria-hidden>
            <line x1="0" y1="2" x2="1000" y2="2" stroke="rgba(27,21,17,.12)" strokeWidth="2" />
            <motion.line x1="0" y1="2" x2="1000" y2="2" stroke="#b45f2b" strokeWidth="3" style={{ pathLength: len }} />
          </svg>
          {steps.map(([h, p], i) => (
            <In key={h} delay={i * 0.15} className={s.step}>
              <div className={s.stepNum}>{i + 1}</div>
              <h3>{h}</h3>
              <p>{p}</p>
            </In>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- features ---------------- */
const SHOW = [
  ["talk", "Talk", "A voice conversation with one gentle correction per turn and a short review at the end."],
  ["path", "My path", "A 12-minute level test, then a week-by-week plan built around your goal."],
  ["classroom", "AI Classroom", "A teacher and two classmates teach any topic you type, scene by scene."],
  ["library", "Library", "Upload your notes or an article and ask questions with sources."],
  ["mistakes", "Mistake book", "Every correction comes back after 1, 3, 7, 14 and 30 days."],
  ["pronounce", "Pronounce", "48 pairs of tricky sounds, with tips in Kannada."],
  ["write", "Write", "A coach that guides your draft one step at a time, never writing it for you."],
  ["games", "Games", "Five-minute rounds: Error Detective, Sentence Order and Vocabulary Pairs."],
] as const;
const SLIDE_MS = 5000;

function Features() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-120px" });
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => setI((x) => (x + 1) % SHOW.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, seen]);
  return (
    <section id="features" className={s.section} style={{ paddingTop: 0 }}>
      <div className={s.wrap}>
        <In>
          <div className={s.eyebrow}>Everything in one place</div>
          <h2 className={s.h2}>
            One app, <span className={s.accent}>every skill.</span>
          </h2>
          <p className={s.lead}>Speaking, listening, reading and writing, built for the English you need at college, at placements and in everyday life.</p>
        </In>
        <div className={s.show} ref={ref}>
          <div className={s.showList} role="tablist" aria-label="Features">
            {SHOW.map(([key, title, text], n) => (
              <button key={key} role="tab" aria-selected={i === n} className={cx(s.showItem, i === n && s.showOn)} onClick={() => setI(n)}>
                <span className={s.showNum}>{String(n + 1).padStart(2, "0")}</span>
                <span className={s.showText}>
                  <b>{title}</b>
                  <AnimatePresence initial={false}>
                    {i === n && (
                      <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} style={{ display: "block", overflow: "hidden" }}>
                        {text}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                {i === n && seen && <motion.span key={`bar${i}`} className={s.showBar} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: SLIDE_MS / 1000, ease: "linear" }} />}
              </button>
            ))}
          </div>
          <In delay={0.1} className={s.showStage}>
            <div className={s.frame}>
              <div className={s.frameBar}>
                <i />
                <i />
                <i />
                <span>kalika-loka · {SHOW[i][1]}</span>
              </div>
              <div className={s.showShot}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.img key={SHOW[i][0]} src={`/landing/${SHOW[i][0]}.png`} alt={`${SHOW[i][1]} screen`} width={1440} height={900} initial={{ opacity: 0, scale: 1.04, filter: "blur(6px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: EASE }} />
                </AnimatePresence>
              </div>
            </div>
          </In>
        </div>
      </div>
    </section>
  );
}

/* ---------------- classroom ---------------- */
const CAST = [
  { l: "K", c: "#b45f2b", n: "Ms. Kavya", r: "Teacher", say: "Have you ever been to Hampi? We use the present perfect for life experience." },
  { l: "A", c: "#4f7a5a", n: "Arjun", r: "Asks why", say: "Why not “Did you go to Hampi?”" },
  { l: "M", c: "#8a5a7a", n: "Meera", r: "Asks for examples", say: "Can we have one more example, ma'am?" },
  { l: "Y", c: "#1b1511", n: "You", r: "Raise your hand", say: "✋ I have a question!" },
];

function Classroom() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-100px" });
  const [who, setWho] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const t = setInterval(() => setWho((w) => (w + 1) % CAST.length), 2800);
    return () => clearInterval(t);
  }, [seen]);
  const rows = [
    ["Past simple", "I went to Hampi last year.", "a finished time"],
    ["Present perfect", "I have been to Hampi.", "life experience"],
  ];
  return (
    <section id="classroom" className={s.section} style={{ paddingTop: 0 }}>
      <div className={cx(s.wrap, s.split)}>
        <In>
          <div className={s.eyebrow}>AI Classroom</div>
          <h2 className={s.h2}>
            The questions you were <span className={s.accent}>too shy to ask.</span>
          </h2>
          <p className={s.lead}>Type any topic. Ms. Kavya teaches it scene by scene with a whiteboard and a quiz, while Arjun and Meera ask what the whole class is wondering.</p>
          <ul className={s.list}>
            {[
              ["Any topic, your level.", "Short (4 scenes) or normal (6 scenes)."],
              ["Raise your hand", "at any moment and the teacher answers you."],
              ["Debate mode", "with Rohan, to practise disagreeing politely."],
              ["Export the lesson", "as one HTML file that works offline."],
            ].map(([b, t], i) => (
              <motion.li key={b} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.1, duration: 0.7, ease: EASE }}>
                <span className={s.tick}>✓</span>
                <span>
                  <b>{b}</b> {t}
                </span>
              </motion.li>
            ))}
          </ul>
        </In>

        <In delay={0.15}>
          <div className={s.board} ref={ref}>
            <div className={s.chalk}>
              <h4>Past simple vs present perfect</h4>
              {rows.map(([a, b, c], i) => (
                <motion.div key={a} className={s.chalkRow} initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }} whileInView={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.4 + i * 1, ease: "easeInOut" }}>
                  <b>{a}:</b> {b} <span style={{ opacity: 0.6 }}>· {c}</span>
                </motion.div>
              ))}
              <svg width="160" height="30" style={{ position: "absolute", right: 20, bottom: 14 }} aria-hidden>
                <motion.path d="M5 20 C 40 5, 80 30, 150 12" fill="none" stroke="#f2c28f" strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, delay: 2.4 }} />
              </svg>
            </div>
            <div style={{ minHeight: 64, marginTop: 18 }}>
              <AnimatePresence mode="wait">
                <motion.div key={who} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease: EASE }} style={{ background: "rgba(255,255,255,.07)", borderRadius: 16, padding: "12px 16px", fontSize: 15 }}>
                  <b style={{ color: "#e29358" }}>{CAST[who].n}:</b> {CAST[who].say}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className={s.cast}>
              {CAST.map((m, i) => (
                <div key={m.n} className={s.castMember}>
                  {who === i && <motion.span layoutId="ring" className={s.ring} transition={{ type: "spring", stiffness: 300, damping: 26 }} />}
                  <motion.span animate={{ scale: who === i ? 1.08 : 1 }} style={{ marginTop: 4 }}>
                    <Av l={m.l} c={m.c} size={56} />
                  </motion.span>
                  <b style={{ fontSize: 13 }}>{m.n}</b>
                  <small>{m.r}</small>
                </div>
              ))}
            </div>
          </div>
        </In>
      </div>
    </section>
  );
}

/* ---------------- numbers ---------------- */
function Numbers() {
  return (
    <section className={s.section} style={{ paddingTop: 0 }}>
      <div className={cx(s.wrap, s.made)}>
        <In className={s.madeHead}>
          <div className={s.eyebrow}>Made for Karnataka</div>
          <h2 className={s.h2}>
            English that sounds <span className={s.accent}>like your life.</span>
          </h2>
          <p className={s.lead}>Bank counters, hostel wardens, auto fares and placement panels. Practise the moments you actually face, with Kannada beside you.</p>
        </In>
        <div className={s.statGrid}>
          <Tilt className={cx(s.statCard, s.cardDark)}>
            <div className={s.statBig}>
              <Counter to={30} />
            </div>
            <div className={s.statLabel}>role-play scenarios</div>
            <div className={s.statChips} aria-hidden>
              <div className={s.statChipTrack}>
                {[...Array(2)].flatMap((_, k) => ["Placement interview", "Bank counter", "Auto fare", "Hostel warden", "Team stand-up", "Doctor visit"].map((c) => <span key={c + k}>{c}</span>))}
              </div>
            </div>
          </Tilt>
          <Tilt className={cx(s.statCard, s.cardTerra)} delay={0.08}>
            <div className={s.statBig}>
              <Counter to={14} />
            </div>
            <div className={s.statLabel}>set right here in India</div>
            <div className={s.statPin} aria-hidden>
              <span />
              <span />
              <span />
            </div>
          </Tilt>
          <Tilt className={s.statCard} delay={0.12}>
            <div className={s.statBig}>
              <Counter to={48} />
            </div>
            <div className={s.statLabel}>pairs of tricky sounds</div>
            <div className={s.statPair} aria-hidden>
              <span className={s.flip}>
                <span>ship</span>
                <span>sheep</span>
              </span>
            </div>
          </Tilt>
          <Tilt className={cx(s.statCard, s.cardSand)} delay={0.2}>
            <div className={s.statBig}>
              <Counter to={16} />
            </div>
            <div className={s.statLabel}>places to practise</div>
            <div className={s.statDots} aria-hidden>
              {Array.from({ length: 16 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${i * 0.18}s` }} />
              ))}
            </div>
          </Tilt>
        </div>
      </div>
    </section>
  );
}

/* ---------------- faq ---------------- */
const FAQ = [
  ["Is it free?", "Yes. Open the app and start talking. There is nothing to buy and no plan to pick."],
  ["Do I need an account?", "No. Your progress is saved on this device the moment you start. You can export it or delete it any time from Profile."],
  ["Does it understand Kannada?", "Yes. You can translate Kannada ⇄ English, and you get Kannada hints and tips while you practise. English stays the main language, so you keep improving."],
  ["Will it grade my accent?", "No. Pronounce compares the words it heard with the words you meant and explains the sound difference. It says plainly that this is not an accent score."],
  ["Who is it for?", "College students and job seekers who understand English but freeze when they have to speak it: in class, in interviews, at placements and in daily life."],
]

type Msg = { id: number; me: boolean; text: string; time: string };
const clock = () => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

function Faq() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 0, me: false, text: "Namaskara! 👋 I'm Kavya from Kalika Loka. Tap a question below and I'll answer.", time: "" },
  ]);
  const [typing, setTyping] = useState(false);
  const [asked, setAsked] = useState<number[]>([]);
  const body = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);
  function ask(i: number) {
    if (typing) return;
    const [q, a] = FAQ[i];
    setAsked((x) => [...x, i]);
    setMsgs((m) => [...m, { id: m.length, me: true, text: q, time: clock() }]);
    setTyping(true);
    timer.current = setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { id: m.length, me: false, text: a, time: clock() }]);
    }, 1300);
  }
  const left = FAQ.map((f, i) => i).filter((i) => !asked.includes(i));
  return (
    <section id="faq" className={s.section} style={{ paddingTop: 0 }}>
      <div className={cx(s.wrap, s.split)}>
        <In>
          <div className={s.eyebrow}>Questions</div>
          <h2 className={s.h2}>
            Just <span className={s.accent}>ask us.</span>
          </h2>
          <p className={s.lead}>Tap a question in the chat and Kavya will answer, the same way she does inside the app: short, clear and friendly.</p>
        </In>
        <In delay={0.1}>
          <div className={s.wa}>
            <div className={s.waHead}>
              <Av l="K" c="#b45f2b" size={40} />
              <div>
                <b>Kavya · Kalika Loka</b>
                <small>{typing ? "typing…" : "online"}</small>
              </div>
            </div>
            <div className={s.waBody} ref={body}>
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
                <button className={s.waChip} onClick={() => setAsked([])}>
                  ↺ Ask again
                </button>
              ) : (
                left.map((i) => (
                  <button key={i} className={s.waChip} onClick={() => ask(i)} disabled={typing}>
                    {FAQ[i][0]}
                  </button>
                ))
              )}
            </div>
          </div>
        </In>
      </div>
    </section>
  );
}

/* ---------------- final ---------------- */
function Final() {
  return (
    <>
      <section className={s.final}>
        <div className={s.orbit} aria-hidden />
        <div className={cx(s.orbit, s.orbit2)} aria-hidden />
        <div className={s.wrap} style={{ position: "relative" }}>
          <In>
            <div className={s.eyebrow}>Your first conversation is waiting</div>
            <div className={s.finalKn} lang="kn">
              ಕಲಿಯುತ್ತಾ ಇರಿ.
            </div>
            <div className={s.h2} style={{ marginTop: 6 }}>
              Keep <span className={s.accent}>learning.</span>
            </div>
            <div className={s.ctas} style={{ justifyContent: "center" }}>
              <Link href="/dashboard" className={cx(s.btn, s.primary)}>
                Start talking, free <span className={s.arrow}>→</span>
              </Link>
              <Link href="/path" className={cx(s.btn, s.ghost)}>
                Take the level test
              </Link>
            </div>
          </In>
        </div>
      </section>
      <footer className={cx(s.wrap, s.footer)}>
        <span>
          <b style={{ color: "#1b1511" }}>Kalika Loka</b> · ಕಲಿಕಾ ಲೋಕ · a world of learning
        </span>
        <span>
          Built with care by <b style={{ color: "#1b1511" }}>Jayanth</b> and <b style={{ color: "#1b1511" }}>Prashanth</b>
        </span>
      </footer>
    </>
  );
}

export default function Landing() {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <div className={s.page}>
      <motion.div className={s.progress} style={{ scaleX: bar }} />
      <div className={s.grain} aria-hidden />
      <Nav />
      <main>
        <Hero />
        <Banner />
        <Marquee />
        <How />
        <Features />
        <Classroom />
        <Numbers />
        <Faq />
        <Final />
      </main>
    </div>
  );
}
