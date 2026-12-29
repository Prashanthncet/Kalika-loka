"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import FavoriteRounded from "@mui/icons-material/FavoriteRounded";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import PauseRounded from "@mui/icons-material/PauseRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import StarRounded from "@mui/icons-material/StarRounded";
import TouchAppRounded from "@mui/icons-material/TouchAppRounded";
import WorkOutlineRounded from "@mui/icons-material/WorkOutlineRounded";
import { nav } from "@/components/nav";
import { PC, hoursMinutes, shortDate, type LearnerProfile, type Recap } from "./theme";

type Slide = { key: string; ms: number; bg: string; word: string; body: React.ReactNode };

const DARK = `radial-gradient(120% 80% at 50% 0%, #2a1b12, ${PC.stage} 70%)`;
const SAGE = "radial-gradient(90% 60% at 40% 15%, #3f9a80, #24503a 45%, #100c07)";
const AMBER = "radial-gradient(100% 70% at 85% 8%, #d8a52b, #8a4a1d 45%, #1f0c08)";

const rise = (delay: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } });

function Line({ d = 0, children, big, small }: { d?: number; children: React.ReactNode; big?: boolean; small?: boolean }) {
  return (
    <motion.div {...rise(d)}>
      <Typography
        component="p"
        sx={{
          fontSize: big ? "clamp(26px, min(12vw, 9vh), 64px)" : small ? "clamp(12px, min(4vw, 4vh), 17px)" : "clamp(15px, min(6vw, 5vh), 28px)",
          fontWeight: big ? 800 : small ? 500 : 650,
          lineHeight: big ? 1.08 : 1.3,
          letterSpacing: big ? "-0.03em" : "-0.01em",
          color: small ? "rgba(244,238,228,.82)" : PC.cream,
          overflowWrap: "anywhere",
        }}
      >
        {children}
      </Typography>
    </motion.div>
  );
}

function CountUp({ to, format = String }: { to: number; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const a = animate(0, to, { duration: 1.1, delay: 0.3, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => a.stop();
  }, [to, reduce]);
  return <>{format(reduce ? to : n)}</>;
}

function Initial({ name }: { name: string }) {
  return (
    <motion.div initial={{ scale: 0.4, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 180, damping: 14 }}>
      <Box aria-hidden sx={{ width: 64, height: 64, borderRadius: "42%", bgcolor: PC.cream, color: PC.card, display: "grid", placeItems: "center" }}>
        <Box component="span" className="serif" sx={{ fontSize: 38, lineHeight: 1 }}>
          {[...name][0]?.toUpperCase()}
        </Box>
      </Box>
    </motion.div>
  );
}

// Interview has its own page but no menu entry.
const iconFor = (href: string) => (href === "/interview" ? WorkOutlineRounded : (nav.find((n) => n.href === href)?.icon ?? StarRounded));
const TINTS = ["#e29358", "#63dd8d", "#f2c14e", "#7fc7e8", "#e8899a", "#c4a5f0"];

/** "Again and again": the things you practise most, floating past. */
function Orbit({ features }: { features: Recap["features"] }) {
  const loop = [...features, ...features, ...features, ...features];
  return (
    <Box aria-hidden sx={{ position: "absolute", top: 0, bottom: 0, right: "6%", width: 132, overflow: "hidden" }}>
      <motion.div animate={{ y: ["0%", "-50%"] }} transition={{ duration: 14, ease: "linear", repeat: Infinity }} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        {loop.map((f, i) => {
          const Icon = iconFor(f.href);
          return (
            <Box key={i} sx={{ width: 104, height: 104, flexShrink: 0, mb: 2.5, ml: i % 2 ? 3 : -3, borderRadius: "50%", bgcolor: TINTS[i % features.length % TINTS.length], color: "#1f0c08", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0.25 }}>
              <Icon sx={{ fontSize: 34 }} />
              <Typography sx={{ fontSize: 11.5, fontWeight: 700, lineHeight: 1.1, px: 1, textAlign: "center" }}>{f.label}</Typography>
            </Box>
          );
        })}
      </motion.div>
    </Box>
  );
}

function buildSlides(r: Recap, user: LearnerProfile, onClose: () => void): Slide[] {
  const out: Slide[] = [];
  const tip = (text: string, d: number) => (
    <motion.div {...rise(d)} style={{ textAlign: "center" }}>
      <TouchAppRounded sx={{ fontSize: 34, color: PC.cream }} />
      <Typography sx={{ fontWeight: 600, color: PC.cream }}>{text}</Typography>
    </motion.div>
  );
  out.push({
    key: "how",
    ms: 3200,
    bg: PC.stage,
    word: "",
    body: (
      <Box sx={{ display: "grid", gap: "min(40px, 5vh)", justifyItems: "center", width: "100%" }}>
        {tip("Tap twice to pause", 0.1)}
        {tip("Tap once for next", 0.25)}
        {tip("Hold to share", 0.4)}
      </Box>
    ),
  });
  out.push({
    key: "hey",
    ms: 2800,
    bg: DARK,
    word: "AKSHARA",
    body: (
      <Box sx={{ display: "grid", gap: 3, justifyItems: "center", width: "100%", textAlign: "center" }}>
        <Initial name={user.name} />
        <Line d={0.25}>hey, {user.name}!</Line>
      </Box>
    ),
  });
  out.push({
    key: "journey",
    ms: 6000,
    bg: DARK,
    word: "JOURNEY",
    body: (
      <Box sx={{ display: "grid", gap: "min(12px, 1.2vh)" }}>
        <Line>you started your journey on Akshara Loka on</Line>
        <Line d={0.3} big>
          {shortDate(r.joinedAt)}
        </Line>
        {r.totalMinutes > 0 ? (
          <>
            <Line d={0.8}>and you have practised English for about</Line>
            <Line d={1.1} big>
              <CountUp to={r.totalMinutes} format={hoursMinutes} />
            </Line>
            <Line d={1.7} small>
              that is a fine start, keep going!
            </Line>
          </>
        ) : (
          <Line d={0.8}>your practice time starts with your very first task.</Line>
        )}
      </Box>
    ),
  });
  out.push({
    key: "month",
    ms: 5000,
    bg: DARK,
    word: r.month.name.toUpperCase(),
    body: (
      <Box sx={{ width: "100%" }}>
        <Box sx={{ textAlign: "right" }}>
          <Line>{r.month.name} is</Line>
          <Line d={0.2} big>
            <Box component="span" sx={{ fontSize: "1.5em" }}>
              <CountUp to={r.month.percentGone} format={(n) => `${n}%`} />
            </Box>
          </Line>
        </Box>
        <Line d={0.4} small>
          gone, out of 100%
        </Line>
        <Box role="img" aria-label={`${r.month.percentGone}% of the month has passed`} sx={{ mt: 1, mb: "min(24px, 3vh)", height: "min(40px, 8vh)", borderRadius: 99, bgcolor: "#d9d5cf", p: "4px" }}>
          <motion.div initial={{ width: "8%" }} animate={{ width: `${r.month.percentGone}%` }} transition={{ delay: 0.5, duration: 1.2, ease: "easeOut" }} style={{ height: "100%", borderRadius: 99, background: "linear-gradient(90deg, #35c46f, #c9f566)" }} />
        </Box>
        <Line d={1.2}>
          You practised on {r.month.daysPractised} of {r.month.daysGone} days.
        </Line>
      </Box>
    ),
  });

  if (r.features.length === 0) {
    out.push({
      key: "empty",
      ms: 9000,
      bg: SAGE,
      word: "START",
      body: (
        <Box sx={{ display: "grid", gap: 2.5, justifyItems: "start" }}>
          <Line big>Your story starts today.</Line>
          <Line d={0.4}>Practise once and this recap fills up with your own numbers.</Line>
          <Button component={Link} href="/mission" onClick={onClose} variant="contained" size="large" sx={{ minHeight: 48 }}>
            Start today&apos;s mission
          </Button>
        </Box>
      ),
    });
    return out;
  }

  if (r.weekday) {
    const w = r.weekday;
    out.push({
      key: "weekday",
      ms: 5500,
      bg: DARK,
      word: w.name.toUpperCase(),
      body: (
        <Box sx={{ display: "grid", gap: 1 }}>
          <Line>and so far,</Line>
          <Line d={0.3} big>
            {w.name.toUpperCase()}
          </Line>
          <Line d={0.6} small>
            is your favourite day to practise
          </Line>
          <Box sx={{ mt: "min(32px, 4vh)" }}>
            <Line d={1.1}>
              about <CountUp to={w.minutes} /> minutes{w.morePercent ? `, ${w.morePercent}% more than your 2nd best day!` : "!"}
            </Line>
          </Box>
        </Box>
      ),
    });
  }
  if (r.month.minutes > 0) {
    out.push({
      key: "minutes",
      ms: 4500,
      bg: SAGE,
      word: "",
      body: (
        <Box sx={{ width: "100%" }}>
          <Line small>This</Line>
          <Line d={0.2} big>
            {r.month.name}
          </Line>
          <Box sx={{ textAlign: "right", my: "min(40px, 4vh)" }}>
            <Line d={0.7} big>
              <Box component="span" sx={{ fontSize: "1.7em" }}>
                <CountUp to={r.month.minutes} />
              </Box>
            </Line>
            <Line d={0.8} small>
              minutes
            </Line>
          </Box>
          <Line d={1.3} small>
            you practised for about {r.month.minutes} {r.month.minutes === 1 ? "minute" : "minutes"}
          </Line>
        </Box>
      ),
    });
  }
  out.push({
    key: "again",
    ms: 5500,
    bg: AMBER,
    word: "",
    body: (
      <>
        <Orbit features={r.features.slice(0, 6)} />
        <Box sx={{ position: "relative", maxWidth: "calc(100% - 150px)" }}>
          <Line d={0.3}>Again</Line>
          <Line d={0.8}>And again.</Line>
          <Box component="p" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
            You practise {r.features.map((f) => f.label).join(", ")} the most.
          </Box>
        </Box>
      </>
    ),
  });

  const fav = r.features[0];
  const FavIcon = iconFor(fav.href);
  out.push({
    key: "favourite",
    ms: 6500,
    bg: AMBER,
    word: "",
    body: (
      <Box sx={{ width: "100%", display: "grid", gap: "min(20px, 2vh)" }}>
        <Box>
          <Line big>
            Your <FavoriteRounded titleAccess="favourite" sx={{ fontSize: "0.8em", verticalAlign: "-0.05em" }} />
          </Line>
          <Line small>practice</Line>
        </Box>
        <motion.div initial={{ scale: 0.3, borderRadius: "50%" }} animate={{ scale: 1, borderRadius: "22%" }} transition={{ delay: 0.3, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} style={{ width: "min(62vw, 30vh, 240px)", aspectRatio: "1", justifySelf: "center", display: "grid", placeItems: "center", background: `linear-gradient(145deg, ${PC.cream}, ${PC.accent})`, color: "#2a1205" }}>
          <FavIcon sx={{ fontSize: "min(110px, 14vh)" }} />
        </motion.div>
        <Box>
          <Line d={0.9} big>
            {fav.label}
          </Line>
          <Line d={1.1} small>
            about {hoursMinutes(fav.minutes)} · first time {shortDate(fav.firstAt)}
          </Line>
        </Box>
        <Box sx={{ textAlign: "right" }}>
          <Line d={1.5}>
            {fav.count} {fav.count === 1 ? "time" : "times"}
          </Line>
        </Box>
      </Box>
    ),
  });
  return out;
}

const shareText = (r: Recap, name: string) =>
  r.features.length === 0
    ? `${name} has just joined Akshara Loka to practise English.`
    : [
    `${name} on Akshara Loka:`,
    `about ${hoursMinutes(r.totalMinutes)} of English practice,`,
    `${r.month.daysPractised} ${r.month.daysPractised === 1 ? "day" : "days"} this ${r.month.name}.`,
        `Favourite: ${r.features[0].label}.`,
      ].join(" ");

/** Story-style player: segments on top; tap for next, double tap to pause, hold to share. */
export default function Stories({ recap, user, onClose }: { recap: Recap; user: LearnerProfile; onClose: () => void }) {
  const reduce = useReducedMotion();
  const slides = buildSlides(recap, user, onClose);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(0); // 0..1 of the current slide
  const [paused, setPaused] = useState(!!reduce);
  const [holding, setHolding] = useState(false);
  const [note, setNote] = useState("");
  const slide = slides[Math.min(i, slides.length - 1)];
  const last = slides.length - 1;
  const downAt = useRef(0);
  const tap = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = useCallback(
    (n: number) => {
      if (n > last) return onClose();
      setI(Math.max(0, n));
      setDone(0);
    },
    [last, onClose],
  );

  useEffect(() => {
    if (paused || holding) return;
    let prev = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      const step = Math.min(now - prev, 200) / slide.ms; // a hidden tab does not skip slides
      prev = now;
      setDone((d) => Math.min(1, d + step));
    }, 50);
    return () => clearInterval(t);
  }, [paused, holding, slide.ms, i]);

  useEffect(() => {
    if (done < 1) return;
    const t = setTimeout(() => go(i + 1), 0);
    return () => clearTimeout(t);
  }, [done, i, go]);

  useEffect(() => () => void (tap.current && clearTimeout(tap.current)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " " && !(e.target as HTMLElement).closest("button, a")) {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, i]);

  async function share() {
    const text = shareText(recap, user.name);
    try {
      if (navigator.share) await navigator.share({ title: "My Akshara Loka recap", text });
      else {
        await navigator.clipboard.writeText(text);
        setNote("Copied. Paste it anywhere to share.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("Could not share from this browser.");
    }
  }

  function release(e: React.PointerEvent) {
    setHolding(false);
    if (!downAt.current || (e.target as HTMLElement).closest("button, a")) return;
    const held = performance.now() - downAt.current;
    downAt.current = 0;
    // share on release: the browser needs a fresh touch to open the share sheet
    if (held >= 550) return void share();
    if (tap.current) {
      clearTimeout(tap.current);
      tap.current = null;
      setPaused((p) => !p);
    } else {
      tap.current = setTimeout(() => {
        tap.current = null;
        go(i + 1);
      }, 260);
    }
  }

  const control = { width: 44, height: 44, color: PC.cream, bgcolor: "rgba(0,0,0,.28)", "&:hover": { bgcolor: "rgba(0,0,0,.45)" } };
  return (
    <Box data-testid="stories" data-slide={slide.key} sx={{ position: "relative", height: "100%", overflow: "hidden", background: slide.bg, color: PC.cream }}>
      <Box sx={{ position: "relative", height: "100%", width: "100%", maxWidth: 520, mx: "auto", display: "flex", flexDirection: "column", pt: "calc(env(safe-area-inset-top) + 10px)", pb: "calc(env(safe-area-inset-bottom) + 10px)" }}>
        <Box aria-label={`Slide ${i + 1} of ${slides.length}`} role="img" sx={{ display: "flex", gap: "4px", px: 2 }}>
          {slides.map((s, n) => (
            <Box key={s.key} sx={{ flex: 1, height: 3, borderRadius: 9, bgcolor: "rgba(244,238,228,.28)", overflow: "hidden" }}>
              <Box sx={{ height: "100%", bgcolor: PC.cream, width: n < i ? "100%" : n === i ? `${done * 100}%` : 0 }} />
            </Box>
          ))}
        </Box>

        <Box
          data-testid="story-touch"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button, a")) return;
            downAt.current = performance.now();
            setHolding(true);
          }}
          onPointerUp={release}
          onPointerCancel={() => {
            downAt.current = 0;
            setHolding(false);
          }}
          onContextMenu={(e) => e.preventDefault()}
          sx={{ flex: 1, minHeight: 0, position: "relative", userSelect: "none", WebkitTouchCallout: "none", touchAction: "manipulation", cursor: "pointer" }}
        >
          {slide.word && (
            <Box aria-hidden sx={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", display: "flex", flexDirection: "column", justifyContent: "center", transform: "rotate(-6deg) scale(1.15)" }}>
              {Array.from({ length: 6 }, (_, n) => (
                <Box key={n} component="span" sx={{ whiteSpace: "nowrap", fontSize: 96, fontWeight: 800, lineHeight: 1.05, color: "rgba(244,238,228,.045)", ml: `${-(n % 3) * 90}px` }}>
                  {`${slide.word} `.repeat(4)}
                </Box>
              ))}
            </Box>
          )}
          <Box key={slide.key} aria-live="polite" sx={{ position: "absolute", inset: 0, px: 3.5, display: "flex", flexDirection: "column", justifyContent: "safe center", overflowY: "auto" }}>
            {slide.body}
          </Box>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, pt: 1 }}>
          <Box aria-hidden className="serif" sx={{ width: 28, height: 28, borderRadius: "28%", border: "2px solid rgba(244,238,228,.6)", color: "rgba(244,238,228,.8)", display: "grid", placeItems: "center", fontSize: 17, lineHeight: 1 }}>
            A
          </Box>
          <Box sx={{ flex: 1 }} />
          <IconButton onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous slide" sx={{ ...control, "&.Mui-disabled": { color: "rgba(244,238,228,.3)" } }}>
            <ChevronLeftRounded />
          </IconButton>
          <IconButton onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"} sx={control}>
            {paused ? <PlayArrowRounded /> : <PauseRounded />}
          </IconButton>
          <IconButton onClick={() => void share()} aria-label="Share my recap" sx={control}>
            <IosShareRounded />
          </IconButton>
          <IconButton onClick={onClose} aria-label="Close recap" sx={control}>
            <CloseRounded />
          </IconButton>
        </Box>
      </Box>
      <Snackbar open={!!note} autoHideDuration={3500} onClose={() => setNote("")} message={note} />
    </Box>
  );
}
