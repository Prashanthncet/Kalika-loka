"use client";
/** Phone landing (below md): Material 3 feel with shortcut circles, stories, swipeable cards and a floating CTA bar. */
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import MicNoneOutlined from "@mui/icons-material/MicNoneOutlined";
import GraphicEqOutlined from "@mui/icons-material/GraphicEqOutlined";
import ExtensionOutlined from "@mui/icons-material/ExtensionOutlined";
import Groups2Outlined from "@mui/icons-material/Groups2Outlined";
import LocalLibraryOutlined from "@mui/icons-material/LocalLibraryOutlined";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import WifiOff from "@mui/icons-material/WifiOff";
import { Classroom, FOOT_LINKS, OfflinePanel, PLACES } from "./Desktop";
import { Conversation, Count, cx, EASE, FACTS, FaqChat, FEATURES, GameMock, GAMES, In, ThemeSwitch, Waves } from "./parts";
import s from "./landing.module.css";

const QUICK = [
  [RecordVoiceOverOutlined, "Talk", "/talk"],
  [MicNoneOutlined, "Role-play", "/speak"],
  [GraphicEqOutlined, "Pronounce", "/pronounce"],
  [ExtensionOutlined, "Games", "/games"],
  [Groups2Outlined, "Classroom", "/classroom"],
  [LocalLibraryOutlined, "Library", "/library"],
  [RouteOutlined, "My path", "/path"],
  [FactCheckOutlined, "Mistakes", "/mistakes"],
] as const;

const WORDS = ["in class.", "at interviews.", "with anyone.", "without fear."];

function Rotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <span className={s.rot}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.em key={WORDS[i]} initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={{ duration: 0.55, ease: EASE }}>
          {WORDS[i]}
        </motion.em>
      </AnimatePresence>
    </span>
  );
}

function Head({ title, sub, action }: { title: ReactNode; sub?: string; action?: [string, string] }) {
  return (
    <div className={s.mHead}>
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <Link href={action[1]} className={s.mHeadAction}>
          {action[0]} <ArrowForwardRounded fontSize="inherit" />
        </Link>
      )}
    </div>
  );
}

const JOURNEY = [
  [RecordVoiceOverOutlined, "Speak", "Say it out loud, or type it. The tutor answers in a calm voice, with Kannada hints.", "/talk"],
  [FactCheckOutlined, "Get one fix", "One correction per turn, the one that matters most, with a short reason.", "/talk"],
  [GraphicEqOutlined, "It comes back", "Corrections return after 1, 3, 7, 14 and 30 days, until they stick.", "/mistakes"],
  [RouteOutlined, "Level up", "Your path adapts as you improve, from A1 to C1.", "/path"],
] as const;

/** Stories-style explainer: segmented progress, auto-advance, tap the sides, hold to pause. */
function Stories() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || !seen) return;
    const t = setTimeout(() => setI((x) => (x + 1) % JOURNEY.length), 4200);
    return () => clearTimeout(t);
  }, [i, paused, seen]);
  const [Icon, title, text, href] = JOURNEY[i];
  return (
    <div ref={ref} className={s.story} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
      <div className={s.storyBars}>
        {JOURNEY.map((_, k) => (
          <span key={k}>
            <span key={`${k}-${i}`} className={cx(k < i && s.barFull, k === i && (paused || !seen ? s.barHalf : s.barRun))} />
          </span>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} className={s.storyBody} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: EASE }}>
          <span className={s.storyNum} aria-hidden>
            {i + 1}
          </span>
          <span className={s.storyIcon}>
            <Icon />
          </span>
          <p className={s.storyStep}>
            Step {i + 1} of {JOURNEY.length}
          </p>
          <p className={s.storyTitle}>{title}</p>
          <p className={s.storyText}>{text}</p>
          <Link href={href} className={s.storyBtn}>
            Open <ArrowForwardRounded fontSize="inherit" />
          </Link>
        </motion.div>
      </AnimatePresence>
      <button type="button" aria-label="Previous step" className={s.storyPrev} onClick={() => setI((x) => (x - 1 + JOURNEY.length) % JOURNEY.length)} />
      <button type="button" aria-label="Next step" className={s.storyNext} onClick={() => setI((x) => (x + 1) % JOURNEY.length)} />
    </div>
  );
}

/** Swipeable stack of the seven games: drag the top card sideways to send it to the back. */
function GameStack() {
  const [order, setOrder] = useState(() => GAMES.map((_, i) => i));
  const next = () => setOrder((o) => [...o.slice(1), o[0]]);
  return (
    <div className={s.mPad}>
      <div className={s.stack}>
        {order
          .slice(0, 3)
          .reverse()
          .map((idx) => {
            const depth = order.indexOf(idx);
            const g = GAMES[idx];
            const top = depth === 0;
            return (
              <motion.div
                key={g.id}
                className={s.stackCard}
                style={{ zIndex: 10 - depth }}
                animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: 1 - depth * 0.25 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                drag={top ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.9}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 80) next();
                }}
              >
                <div className={s.stackInner} aria-hidden={!top}>
                  <span className={s.gameTop}>
                    <span className={s.gameNo}>GAME {idx + 1} OF 7</span>
                    {top ? (
                      <button type="button" className={s.swipeHint} onClick={next}>
                        Swipe ↔
                      </button>
                    ) : (
                      <span className={s.gameItems}>{g.items}</span>
                    )}
                  </span>
                  <div className={s.gameMock}>{top && <GameMock id={g.id} />}</div>
                  <span className={s.gameTitle}>
                    {g.title[0]} <em>{g.title[1]}</em>
                  </span>
                  <span className={s.gameBlurb}>
                    {g.blurb} <b>{g.items}.</b>
                  </span>
                </div>
              </motion.div>
            );
          })}
      </div>
      <div className={s.dots}>
        {GAMES.map((_, k) => (
          <span key={k} className={cx(order[0] === k && s.dotOn)} />
        ))}
      </div>
    </div>
  );
}

/** Horizontal, snap-scrolling strip of real screenshots. */
function ShotStrip() {
  return (
    <div className={s.strip}>
      {FEATURES.map((f) => (
        <Link key={f.key} href={f.href} className={s.stripCard}>
          <span className={s.stripShot}>
            <Image src={`/landing/${f.key}.png`} alt={`The ${f.title} screen`} width={1440} height={900} sizes="300px" />
          </span>
          <span className={s.stripText}>
            <b>
              {f.title} <span lang="kn">{f.kn}</span>
            </b>
            <small>{f.text}</small>
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function Mobile() {
  const hero = useRef<HTMLElement>(null);
  const heroSeen = useInView(hero, { margin: "-35% 0px 0px 0px" });
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const pastHero = scrolled && !heroSeen; // false on the server and at the top of the page

  return (
    <div className={s.mob}>
      <header className={cx(s.mBar, scrolled && s.mBarOn)}>
        <a href="#m-top" className={s.brand} aria-label="Akshara Loka, back to top">
          <span className={s.brandTile}>A</span>
          <span className={s.brandName}>
            Akshara <em>Loka</em>
          </span>
        </a>
        <ThemeSwitch />
        <Link href="/dashboard" className={s.mOpen}>
          Open app <ArrowOutwardRounded fontSize="inherit" />
        </Link>
      </header>

      <main className={s.mMain}>
        <section id="m-top" ref={hero} className={s.mHero}>
          <div className={s.mAurora} aria-hidden>
            <span />
            <span />
          </div>
          <motion.span className={s.mChip} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
            <span className={s.pulseDot} /> Free · no sign-up · works offline
          </motion.span>
          <motion.h1 className={s.mH1} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: EASE }}>
            Speak English
            <br />
            <Rotator />
          </motion.h1>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2, ease: EASE }}>
            <p className={s.mKn} lang="kn">
              ಭಯವಿಲ್ಲದೆ ಇಂಗ್ಲಿಷ್ ಮಾತನಾಡಿ.
            </p>
            <p className={s.mLead}>A voice-first English tutor for Kannada-speaking students. Talk out loud and get one gentle correction at a time.</p>
            <div className={s.mCtas}>
              <Link href="/onboarding" className={cx(s.btn, s.btnTerra, s.btnBlock)}>
                Start talking, free <ArrowForwardRounded className={s.arrow} fontSize="inherit" />
              </Link>
              <Link href="/path" className={cx(s.btn, s.btnTonal, s.btnBlock)}>
                Take the 12-minute level test
              </Link>
            </div>
          </motion.div>
        </section>

        <nav className={s.quick} aria-label="Jump into the app">
          {QUICK.map(([I, label, href], k) => (
            <motion.div key={href} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + k * 0.05, ease: EASE }}>
              <Link href={href} className={s.quickItem}>
                <span className={s.quickIcon}>
                  <I />
                </span>
                <span>{label}</span>
              </Link>
            </motion.div>
          ))}
        </nav>

        <div className={s.mStats}>
          {(
            [
              [FACTS.roleplays, "role-plays"],
              [FACTS.pairs, "sound pairs"],
              [FACTS.games, "games"],
            ] as const
          ).map(([v, l]) => (
            <div key={l}>
              <Count to={v} className={s.mStatNum} />
              <span>{l}</span>
            </div>
          ))}
        </div>
        <p className={s.mOffline}>
          <WifiOff fontSize="inherit" /> Runs fully offline on your computer · 1,200+ game items
        </p>

        <Head title="How it works" sub="Tap the sides, or hold to pause" />
        <Stories />

        <Head title={<>See it <em>in action</em></>} sub="A real exchange, one gentle fix" />
        <In className={s.mPad}>
          <Conversation compact />
        </In>

        <Head title="Inside the app" sub="Swipe through the real screens" action={["Open", "/dashboard"]} />
        <ShotStrip />

        <Head title={<>Seven <em>games</em></>} sub="Five-minute rounds, no AI wait" action={["Play", "/games"]} />
        <GameStack />

        <Head title={<>AI <em>Classroom</em></>} sub="Ms. Kavya teaches; Arjun and Meera ask" action={["Join", "/classroom"]} />
        <In className={s.mPad}>
          <Classroom />
        </In>

        <Head title={<>Made for <em>Karnataka</em></>} sub="14 of the 30 role-plays are set in India" />
        <div className={s.chipTrackWrap} aria-hidden>
          <div className={cx(s.chipTrack, s.chipTrackLight)}>
            {[0, 1].flatMap((k) => PLACES.map((c) => <span key={c + k}>{c}</span>))}
          </div>
        </div>
        <div className={cx(s.mPad, s.mTiles)}>
          <div className={cx(s.mTile, s.madeTerra)}>
            <b className={s.mTileBig}>ship · sheep</b>
            <span>48 tricky sound pairs, with tips in Kannada</span>
          </div>
          <div className={cx(s.mTile, s.madeSand)}>
            <b className={s.mTileBig} lang="kn">
              ಕ ⇄ A
            </b>
            <span>Kannada to English, taught word by word</span>
          </div>
        </div>

        <Head title={<>Offline &amp; <em>private</em></>} sub="Flip the Wi-Fi off. It keeps talking." />
        <In className={s.mPad}>
          <OfflinePanel />
        </In>

        <Head title="Ask anything" sub="Tap a question to get an answer" />
        <In className={s.mPad}>
          <FaqChat compact />
        </In>

        <In className={s.closing}>
          <span className={s.finalSpin} aria-hidden />
          <div className={s.closingInner}>
            <span className={s.closingKn} lang="kn">
              ಕಲಿಯುತ್ತಾ ಇರಿ.
            </span>
            <p className={s.closingTitle}>
              Your first conversation is <em>waiting.</em>
            </p>
            <p className={s.closingText}>Free, no sign-up, and it runs on your own computer.</p>
            <Link href="/onboarding" className={cx(s.btn, s.btnTerra)}>
              Start talking <ArrowForwardRounded className={s.arrow} fontSize="inherit" />
            </Link>
          </div>
        </In>
      </main>

      <footer className={cx(s.foot, s.mFoot)}>
        <Waves />
        <div className={s.footBody}>
          <div className={s.mFootIn}>
            <p className={s.mFootWord}>
              Akshara <em lang="kn">ಲೋಕ</em>
            </p>
            <p className={s.mFootSub}>Akshara Loka · a world of letters</p>
            <div className={s.mFootLinks}>
              {FOOT_LINKS.flatMap(([, l]) => l)
                .filter(([h]) => ["/talk", "/games", "/path", "/classroom", "/library", "/profile"].includes(h))
                .map(([href, l]) => (
                  <Link key={href} href={href}>
                    {l}
                  </Link>
                ))}
            </div>
            <p className={s.mFootBy}>
              Built with care by <b>Jayanth</b> and <b>Prashanth</b>
            </p>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {pastHero && (
          <motion.div className={s.fab} initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}>
            <span className={s.fabIcon} aria-hidden>
              <GraphicEqOutlined fontSize="small" />
            </span>
            <span className={s.fabText}>
              <b>Ready to talk?</b>
              <small>Free · offline · no sign-up</small>
            </span>
            <Link href="/onboarding" className={s.fabBtn}>
              Start <ArrowForwardRounded fontSize="inherit" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
