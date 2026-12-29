"use client";
/** The rich desktop / tablet-landscape landing (md and up). The phone layout lives in Mobile.tsx. */
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import ExtensionOutlined from "@mui/icons-material/ExtensionOutlined";
import TheaterComedyOutlined from "@mui/icons-material/TheaterComedyOutlined";
import GraphicEqOutlined from "@mui/icons-material/GraphicEqOutlined";
import WifiOff from "@mui/icons-material/WifiOff";
import LockOutlined from "@mui/icons-material/LockOutlined";
import MemoryRounded from "@mui/icons-material/MemoryRounded";
import KeyOffOutlined from "@mui/icons-material/KeyOffOutlined";
import DownloadOutlined from "@mui/icons-material/DownloadOutlined";
import { Avatar, Conversation, Count, cx, EASE, Eyebrow, FACTS, FaqChat, FEATURES, GameMock, GAMES, In, ThemeSwitch, Waves } from "./parts";
import s from "./landing.module.css";

const NAV = [
  ["how", "How it works"],
  ["features", "Features"],
  ["games", "Games"],
  ["offline", "Offline"],
  ["faq", "FAQ"],
] as const;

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
        <a href="#top" className={s.brand} aria-label="Akshara Loka, back to top">
          <span className={s.brandTile}>A</span>
          <span className={s.brandText}>
            <span className={s.brandName}>
              Akshara <em>Loka</em>
            </span>
            <span className={s.brandKn} lang="kn">
              ಅಕ್ಷರ ಲೋಕ
            </span>
          </span>
        </a>
        <nav className={s.links} aria-label="Sections">
          {NAV.map(([id, l]) => (
            <a key={id} href={`#${id}`}>
              {l}
            </a>
          ))}
        </nav>
        <div className={s.navEnd}>
          <ThemeSwitch />
          <Link href="/dashboard" className={cx(s.btn, s.btnSm, s.btnInk)}>
            Open the app <ArrowForwardRounded className={s.arrow} fontSize="inherit" />
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ hero */

const STARTS = [
  { Icon: RouteOutlined, title: "Find your level", text: "A 12-minute test, then a week-by-week plan for your goal.", href: "/path" },
  { Icon: RecordVoiceOverOutlined, title: "Start talking", text: "Speak out loud and get one gentle correction per turn.", href: "/onboarding" },
  { Icon: ExtensionOutlined, title: "Play a 5-minute game", text: "Seven games from a hand-checked bank. No AI wait.", href: "/games" },
];

function Hero() {
  return (
    <section id="top" className={s.hero}>
      <div className={s.heroBg} aria-hidden />
      <div aria-hidden className={s.heroKnLayer}>
        <span style={{ top: "14%", left: "2%" }}>ಕ</span>
        <span style={{ top: "62%", left: "44%", animationDelay: "-5s" }}>ಲಿ</span>
        <span style={{ top: "8%", right: "3%", animationDelay: "-9s" }}>ಕಾ</span>
      </div>
      <div className={cx(s.wrap, s.heroGrid)}>
        <div>
          <motion.p className={s.kicker} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <span className={s.kickerRule} /> Spoken English <span className={s.kickerAc}>· ಕನ್ನಡದ ಜೊತೆ</span>
          </motion.p>
          <h1 className={s.h1}>
            {["Speak", "English"].map((w, i) => (
              <span key={w} className={s.mask}>
                <motion.span initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.07, ease: EASE }}>
                  {w}
                </motion.span>
              </span>
            ))}
            <br />
            <span className={s.mask}>
              <motion.span initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.26, ease: EASE }}>
                without the{" "}
                <span className={s.underlineWrap}>
                  <em>fear.</em>
                  <svg viewBox="0 0 300 24" className={s.underline} aria-hidden>
                    <motion.path d="M4 18 C 80 6, 200 4, 296 12" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: 1, ease: EASE }} />
                  </svg>
                </span>
              </motion.span>
            </span>
          </h1>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5, ease: EASE }}>
            <p className={s.heroKn} lang="kn">
              ಭಯವಿಲ್ಲದೆ ಇಂಗ್ಲಿಷ್ ಮಾತನಾಡಿ.
            </p>
            <p className={s.lead}>
              A voice-first English tutor for Kannada-speaking students. Talk out loud, get <b>one gentle correction</b> at a time, and practise the moments you actually face. It runs fully offline.
            </p>
            <div className={s.ctaBox}>
              <span className={s.ctaMic} aria-hidden>
                <GraphicEqOutlined />
              </span>
              <span className={s.ctaBoxText}>
                <b>Your first conversation</b>
                <small>Free · no sign-up · ready in seconds</small>
              </span>
              <Link href="/onboarding" className={cx(s.btn, s.btnTerra)}>
                Start talking <ArrowForwardRounded className={s.arrow} fontSize="inherit" />
              </Link>
            </div>
            <div className={s.trust}>
              <span className={s.trustAv}>
                <Avatar l="K" c="#b45f2b" size={34} />
                <Avatar l="A" c="#4f7a5a" size={34} />
                <Avatar l="M" c="#8a5a7a" size={34} />
                <Avatar l="ಕ" c="#24160f" size={34} />
              </span>
              <span>
                Ms. Kavya, Arjun and Meera are <b>waiting in class</b>
              </span>
            </div>
          </motion.div>
        </div>

        <div className={s.starts}>
          <motion.p className={s.startsLabel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
            Start here
          </motion.p>
          <ol>
            {STARTS.map(({ Icon, title, text, href }, i) => (
              <motion.li key={title} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.45 + i * 0.12, ease: EASE }}>
                <Link href={href} className={cx(s.start, i === 1 && s.startOn)} data-spot>
                  <span className={s.startIcon}>
                    <Icon />
                  </span>
                  <span className={s.startBody}>
                    <span className={s.startTitle}>
                      <small>0{i + 1}</small> {title}
                    </span>
                    <span className={s.startText}>{text}</span>
                  </span>
                  <ArrowForwardRounded className={s.startArrow} />
                </Link>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>

      <motion.div className={cx(s.wrap, s.statBar)} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.8, ease: EASE }}>
        {[
          [TheaterComedyOutlined, <Count key="r" to={FACTS.roleplays} />, "role-plays, 14 set in India"],
          [GraphicEqOutlined, <Count key="p" to={FACTS.pairs} />, "minimal pairs, Kannada tips"],
          [ExtensionOutlined, <Count key="g" to={FACTS.games} />, "games, 1,200+ items"],
          [WifiOff, "100%", "offline, on your computer"],
        ].map(([Icon, v, l], i) => {
          const I = Icon as typeof WifiOff;
          return (
            <div key={i} className={s.stat}>
              <I className={s.statIcon} />
              <div>
                <div className={s.statNum}>{v as React.ReactNode}</div>
                <div className={s.statLabel}>{l as string}</div>
              </div>
            </div>
          );
        })}
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ phrase tape */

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

export function Tape() {
  return (
    <div className={s.tape} aria-hidden>
      <div className={s.tapeTrack}>
        {[...PHRASES, ...PHRASES].map(([t, kn], i) => (
          <span key={i} className={kn ? s.tapeKn : undefined}>
            {t} <b>✦</b>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ how it works */

const STEPS = [
  ["Speak", "Say it out loud, or type it. The tutor answers in a calm voice, with Kannada hints when you need them."],
  ["Get one fix", "Not a red page. One correction per turn, the one that matters most, with a short reason."],
  ["It comes back", "Each correction goes into your Mistake book and returns after 1, 3, 7, 14 and 30 days."],
  ["Level up", "Your path adapts as you improve, from A1 to C1, one short session a day."],
];

function How() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 55%"] });
  const len = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  return (
    <section id="how" className={s.section}>
      <div className={cx(s.wrap, s.split)}>
        <div>
          <In>
            <Eyebrow n="01">How it works</Eyebrow>
            <h2 className={s.h2}>
              Ten minutes a day, <em>out loud.</em>
            </h2>
            <p className={s.lead}>Short, regular speaking beats long lectures. Here is what one session feels like.</p>
          </In>
          <ol className={s.steps} ref={ref}>
            <span className={s.stepRail} aria-hidden>
              <motion.span style={{ scaleY: len }} />
            </span>
            {STEPS.map(([h, p], i) => (
              <motion.li key={h} className={s.step} initial={{ opacity: 0, x: -18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}>
                <span className={s.stepNum}>{i + 1}</span>
                <div>
                  <h3>{h}</h3>
                  <p>{p}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
        <In delay={0.1} className={s.howStage}>
          <Conversation />
          <div className={cx(s.float, s.f1)}>
            <span className={s.floatAc}>+12 XP</span>
            <small>talk session</small>
          </div>
          <div className={cx(s.float, s.f2)}>
            <span style={{ color: "var(--sage)" }}>▲</span>
            <div>
              A2 → B1
              <small>level test</small>
            </div>
          </div>
        </In>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ features (real screenshots) */

const SLIDE_MS = 5200;

function Features() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-120px" });
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => setI((x) => (x + 1) % FEATURES.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, seen]);
  const f = FEATURES[i];
  return (
    <section id="features" className={cx(s.section, s.sectionTint)}>
      <div className={s.wrap}>
        <In className={s.headRow}>
          <div>
            <Eyebrow n="02">Everything in one place</Eyebrow>
            <h2 className={s.h2}>
              One app, <em>every skill.</em>
            </h2>
          </div>
          <p className={s.lead}>Speaking, listening, reading and writing, built for the English you need at college, at placements and in everyday life.</p>
        </In>
        <div className={s.show} ref={ref}>
          <div className={s.showList} role="tablist" aria-label="Features">
            {FEATURES.map((x, n) => (
              <button type="button" key={x.key} role="tab" aria-selected={i === n} className={cx(s.showItem, i === n && s.showOn)} onClick={() => setI(n)}>
                <span className={s.showNum}>{String(n + 1).padStart(2, "0")}</span>
                <span className={s.showText}>
                  <b>
                    {x.title} <span lang="kn">{x.kn}</span>
                  </b>
                  <AnimatePresence initial={false}>
                    {i === n && (
                      <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className={s.showDesc}>
                        {x.text}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                {i === n && seen && <motion.span key={`bar${i}`} className={s.showBar} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: SLIDE_MS / 1000, ease: "linear" }} />}
              </button>
            ))}
          </div>
          <In delay={0.1}>
            <div className={s.frame}>
              <div className={s.frameBar}>
                <i />
                <i />
                <i />
                <span>localhost · {f.title}</span>
                <Link href={f.href} className={s.frameOpen}>
                  Open <ArrowForwardRounded fontSize="inherit" />
                </Link>
              </div>
              <div className={s.shot}>
                <AnimatePresence initial={false}>
                  <motion.div key={f.key} className={s.shotLayer} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: EASE }}>
                    <Image src={`/landing/${f.key}.png`} alt={`The ${f.title} screen in Akshara Loka`} width={1440} height={900} sizes="(max-width: 1240px) 60vw, 720px" />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </In>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ games */

function Games() {
  return (
    <section id="games" className={cx(s.section, s.band)}>
      <div className={s.bandGlow} aria-hidden />
      <div className={s.wrap}>
        <In className={s.headRow}>
          <div>
            <Eyebrow n="03" light>
              Play to practise
            </Eyebrow>
            <h2 className={s.h2}>
              Seven games, <em>real English.</em>
            </h2>
          </div>
          <p className={s.lead}>
            Five-minute rounds from a bank of <b>1,200+ hand-checked items</b>, so they work instantly, without waiting for the AI. Every round earns XP and keeps your streak alive.
          </p>
        </In>
        <div className={s.gameGrid}>
          {GAMES.map((g, i) => (
            <In key={g.id} delay={(i % 4) * 0.06} className={cx(s.gameCell, i === 0 && s.gameWide)}>
              <Link href="/games" className={s.game} data-spot>
                <span className={s.gameTop}>
                  <span className={s.gameNo}>GAME {i + 1}</span>
                  <span className={s.gameItems}>{g.items}</span>
                </span>
                <div className={s.gameMock}>
                  <GameMock id={g.id} />
                </div>
                <span className={s.gameTitle}>
                  {g.title[0]} <em>{g.title[1]}</em>
                </span>
                <span className={s.gameBlurb}>{g.blurb}</span>
              </Link>
            </In>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ classroom */

const CAST = [
  { l: "K", c: "#b45f2b", n: "Ms. Kavya", r: "Teacher", say: "Have you ever been to Hampi? We use the present perfect for life experience." },
  { l: "A", c: "#4f7a5a", n: "Arjun", r: "Asks why", say: "Why not “Did you go to Hampi?”" },
  { l: "M", c: "#8a5a7a", n: "Meera", r: "Asks for examples", say: "Can we have one more example, ma'am?" },
  { l: "Y", c: "#3a2519", n: "You", r: "Raise your hand", say: "✋ I have a question!" },
];

export function Classroom() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-100px" });
  const [who, setWho] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const t = setInterval(() => setWho((w) => (w + 1) % CAST.length), 2800);
    return () => clearInterval(t);
  }, [seen]);
  return (
    <div className={s.board} ref={ref}>
      <div className={s.chalk}>
        <h4>Past simple vs present perfect</h4>
        {[
          ["Past simple", "I went to Hampi last year.", "a finished time"],
          ["Present perfect", "I have been to Hampi.", "life experience"],
        ].map(([a, b, c], i) => (
          <motion.div key={a} className={s.chalkRow} initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }} whileInView={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.4 + i, ease: "easeInOut" }}>
            <b>{a}:</b> {b} <span>· {c}</span>
          </motion.div>
        ))}
      </div>
      <div className={s.boardSay}>
        <AnimatePresence mode="wait">
          <motion.div key={who} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease: EASE }}>
            <b>{CAST[who].n}:</b> {CAST[who].say}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className={s.cast}>
        {CAST.map((m, i) => (
          <div key={m.n} className={s.castMember}>
            <span className={cx(s.ring, who === i && s.ringOn)} aria-hidden />
            <Avatar l={m.l} c={m.c} size={52} />
            <b>{m.n}</b>
            <small>{m.r}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClassroomSection() {
  return (
    <section id="classroom" className={s.section}>
      <div className={cx(s.wrap, s.split)}>
        <In>
          <Eyebrow n="04">AI Classroom</Eyebrow>
          <h2 className={s.h2}>
            The questions you were <em>too shy to ask.</em>
          </h2>
          <p className={s.lead}>Type any topic. Ms. Kavya teaches it scene by scene with a whiteboard and a quiz, while Arjun and Meera ask what the whole class is wondering.</p>
          <ul className={s.ticks}>
            {[
              ["Any topic, your level.", "Short (4 scenes) or normal (6 scenes)."],
              ["Raise your hand", "at any moment and the teacher answers you."],
              ["Debate mode", "with Rohan, to practise disagreeing politely."],
              ["Export the lesson", "as one HTML file that works offline."],
            ].map(([b, t]) => (
              <li key={b}>
                <span className={s.tick}>✓</span>
                <span>
                  <b>{b}</b> {t}
                </span>
              </li>
            ))}
          </ul>
        </In>
        <In delay={0.12}>
          <Classroom />
        </In>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ made for Karnataka */

export const PLACES = ["Placement HR round", "Bank counter", "Auto-rickshaw fare", "Hostel warden", "Railway enquiry", "Team stand-up", "College office", "Doctor visit"];

function Karnataka() {
  return (
    <section className={cx(s.section, s.sectionTint)}>
      <div className={s.wrap}>
        <In className={s.headRow}>
          <div>
            <Eyebrow n="05">Made for Karnataka</Eyebrow>
            <h2 className={s.h2}>
              English that sounds <em>like your life.</em>
            </h2>
          </div>
          <p className={s.lead}>Bank counters, hostel wardens, auto fares and placement panels. Practise the moments you actually face, with Kannada beside you.</p>
        </In>
        <div className={s.made}>
          <In className={cx(s.madeCard, s.madeDark)}>
            <div className={s.madeBig}>
              <Count to={FACTS.roleplays} />
            </div>
            <div className={s.madeLabel}>role-plays, each with a goal and target phrases</div>
            <div className={s.chipTrackWrap} aria-hidden>
              <div className={s.chipTrack}>
                {[0, 1].flatMap((k) => PLACES.map((c) => <span key={c + k}>{c}</span>))}
              </div>
            </div>
          </In>
          <In delay={0.06} className={cx(s.madeCard, s.madeTerra)}>
            <div className={s.madeBig}>
              <Count to={FACTS.india} />
            </div>
            <div className={s.madeLabel}>set right here in India</div>
            <div className={s.madeKn} lang="kn">
              ಬೆಂಗಳೂರು · ಮೈಸೂರು · ಹುಬ್ಬಳ್ಳಿ
            </div>
          </In>
          <In delay={0.12} className={s.madeCard}>
            <div className={s.madeBig}>
              <Count to={FACTS.pairs} />
            </div>
            <div className={s.madeLabel}>pairs of tricky sounds, in {FACTS.soundGroups} groups</div>
            <div className={s.flipPair} aria-hidden>
              <span className={s.flip}>
                <span>ship</span>
                <span>sheep</span>
              </span>
              <span className={s.flipTip} lang="kn">
                ಚಿಕ್ಕ ‘ಇ’ vs ಉದ್ದ ‘ಈ’
              </span>
            </div>
          </In>
          <In delay={0.18} className={cx(s.madeCard, s.madeSand)}>
            <div className={s.madeBig}>ಕ ⇄ A</div>
            <div className={s.madeLabel}>Kannada to English, taught word by word</div>
            <div className={s.translate} aria-hidden>
              <span lang="kn">ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ</span>
              <b>I didn&apos;t understand.</b>
            </div>
          </In>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ offline & privacy */

export function OfflinePanel() {
  const [net, setNet] = useState(true);
  return (
    <div className={s.sys} data-spot>
      <div className={s.sysHead}>
        <span>This computer</span>
        <button type="button" className={cx(s.switch, net && s.switchOn)} role="switch" aria-checked={net} aria-label="Internet connection" onClick={() => setNet((x) => !x)}>
          <span />
        </button>
        <small>{net ? "Wi-Fi on" : "Wi-Fi off"}</small>
      </div>
      {[
        ["Tutor model", "qwen3:4b-instruct · Ollama"],
        ["Library search", "nomic-embed-text · local"],
        ["Your progress", "saved on this machine"],
        ["Voice", "browser speech, no upload"],
      ].map(([a, b]) => (
        <div key={a} className={s.sysRow}>
          <span className={s.sysDot} />
          <span className={s.sysA}>{a}</span>
          <span className={s.sysB}>{b}</span>
        </div>
      ))}
      <AnimatePresence mode="wait">
        <motion.div key={String(net)} className={s.sysFoot} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          {net ? "All systems local. Try switching the Wi-Fi off →" : "Still talking. Nothing here needed the internet."}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Offline() {
  const points = [
    [WifiOff, "No internet needed", "Practise in a hostel room, on a bus, or in a lab with no Wi-Fi."],
    [KeyOffOutlined, "No account, no API key", "Open it and start. There is nothing to sign up for."],
    [LockOutlined, "Your voice stays here", "Nothing you say is sent to a cloud server."],
    [DownloadOutlined, "Export or delete", "Take your data with you, or wipe it, any time from Profile."],
  ] as const;
  return (
    <section id="offline" className={s.section}>
      <div className={cx(s.wrap, s.split)}>
        <In>
          <Eyebrow n="06">Offline &amp; private</Eyebrow>
          <h2 className={s.h2}>
            Your English stays <em>on your computer.</em>
          </h2>
          <p className={s.lead}>The tutor is a small language model that runs on the machine itself through Ollama. Switch the Wi-Fi off and it keeps going.</p>
          <div className={s.points}>
            {points.map(([I, b, t]) => (
              <div key={b} className={s.point}>
                <span className={s.pointIcon}>
                  <I fontSize="small" />
                </span>
                <div>
                  <b>{b}</b>
                  <p>{t}</p>
                </div>
              </div>
            ))}
          </div>
        </In>
        <In delay={0.12}>
          <OfflinePanel />
          <p className={s.sysNote}>
            <MemoryRounded fontSize="inherit" /> Runs on an ordinary laptop CPU. Replies take a moment; that is the model thinking locally.
          </p>
        </In>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

function Faq() {
  return (
    <section id="faq" className={cx(s.section, s.sectionTint)}>
      <div className={cx(s.wrap, s.split)}>
        <In>
          <Eyebrow n="07">Questions</Eyebrow>
          <h2 className={s.h2}>
            Just <em>ask us.</em>
          </h2>
          <p className={s.lead}>Tap a question in the chat and Kavya will answer, the same way she does inside the app: short, clear and friendly.</p>
        </In>
        <In delay={0.1}>
          <FaqChat />
        </In>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ final CTA */

const GOALS = [
  ["Speak up in", "class."],
  ["Crack the", "interview."],
  ["Clear your", "placements."],
  ["Talk to", "anyone."],
];

function Final() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const [g, setG] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const t = setInterval(() => setG((x) => (x + 1) % GOALS.length), 2600);
    return () => clearInterval(t);
  }, [seen]);
  return (
    <section className={s.finalSec}>
      <In className={s.wrap}>
        <div className={s.final} ref={ref}>
          <span className={s.finalSpin} aria-hidden />
          <div className={s.finalInner}>
            <div className={s.finalWave} aria-hidden>
              {Array.from({ length: 48 }, (_, i) => (
                <span key={i} style={{ animationDelay: `${-((i * 53) % 13) / 10}s`, opacity: 1 - Math.abs(i - 23.5) / 30 }} />
              ))}
            </div>
            <Eyebrow light>Ten minutes a day, and you will</Eyebrow>
            <div className={s.finalLine}>
              <AnimatePresence mode="wait">
                <motion.div key={g} initial={{ opacity: 0, y: 26, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -26, filter: "blur(8px)" }} transition={{ duration: 0.6, ease: EASE }}>
                  {GOALS[g][0]} <em>{GOALS[g][1]}</em>
                </motion.div>
              </AnimatePresence>
            </div>
            <p className={s.finalKn} lang="kn">
              ಕಲಿಯುತ್ತಾ ಇರಿ · keep learning
            </p>
            <div className={s.ctas}>
              <Link href="/onboarding" className={cx(s.btn, s.btnTerra)}>
                Start talking, free <ArrowForwardRounded className={s.arrow} fontSize="inherit" />
              </Link>
              <Link href="/path" className={cx(s.btn, s.btnGhostLight)}>
                Take the level test
              </Link>
            </div>
          </div>
        </div>
      </In>
    </section>
  );
}

/* ------------------------------------------------------------------ footer */

export const FOOT_LINKS: [string, [string, string][]][] = [
  [
    "Practise",
    [
      ["/talk", "Talk"],
      ["/speak", "Role-play"],
      ["/pronounce", "Pronounce"],
      ["/write", "Write"],
      ["/games", "Games"],
    ],
  ],
  [
    "Learn",
    [
      ["/path", "My path"],
      ["/learn", "Lessons"],
      ["/classroom", "Classroom"],
      ["/library", "Library"],
      ["/vocabulary", "Flashcards"],
    ],
  ],
  [
    "You",
    [
      ["/dashboard", "Home"],
      ["/mistakes", "Mistake book"],
      ["/progress", "Progress"],
      ["/translate", "Translate"],
      ["/profile", "Profile & data"],
    ],
  ],
];

function Footer() {
  return (
    <footer className={s.foot}>
      <Waves />
      <div className={s.footBody}>
        <div className={cx(s.wrap, s.footGrid)}>
          <div>
            <span className={s.brand}>
              <span className={cx(s.brandTile, s.brandTileFoot)}>A</span>
              <span className={s.brandName}>
                Akshara <em>Loka</em>
              </span>
            </span>
            <p className={s.footAbout}>An offline, voice-first English tutor for Kannada-speaking college students. Free, private, and patient.</p>
            <span className={s.footPill}>
              <span className={s.pulseDot} /> Runs fully offline · Ollama
            </span>
          </div>
          {FOOT_LINKS.map(([title, links]) => (
            <div key={title}>
              <h4 className={s.footH}>{title}</h4>
              <ul className={s.footList}>
                {links.map(([href, l]) => (
                  <li key={href}>
                    <Link href={href}>{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className={s.wrap}>
          <div className={s.footWord} aria-hidden>
            Akshara <em lang="kn">ಲೋಕ</em>
          </div>
          <div className={s.footBar}>
            <p>
              Built with care by <b>Jayanth</b> and <b>Prashanth</b> · a world of letters
            </p>
            <a href="#top" className={s.footTop}>
              Back to top ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function Desktop() {
  return (
    <div className={s.desk}>
      <Nav />
      <main>
        <Hero />
        <Tape />
        <How />
        <Features />
        <Games />
        <ClassroomSection />
        <Karnataka />
        <Offline />
        <Faq />
        <Final />
      </main>
      <Footer />
    </div>
  );
}
