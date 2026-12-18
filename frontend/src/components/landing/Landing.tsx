"use client";
/**
 * Public landing page. Two layouts share one CSS module: Desktop (md and up) and Mobile (phones, M3 feel);
 * CSS decides which one shows. This root adds the page-wide motion layer: scroll progress and a pointer
 * spotlight on `[data-spot]` cards (fine pointers only, skipped when the user prefers reduced motion).
 */
import { motion, useScroll, useSpring } from "motion/react";
import { useEffect } from "react";
import Desktop from "./Desktop";
import Mobile from "./Mobile";
import s from "./landing.module.css";

export default function Landing() {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    const move = (e: PointerEvent) => {
      const card = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-spot]");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => document.removeEventListener("pointermove", move);
  }, []);

  return (
    <div className={s.page}>
      <motion.div className={s.progress} style={{ scaleX: bar }} aria-hidden />
      <Desktop />
      <Mobile />
    </div>
  );
}
