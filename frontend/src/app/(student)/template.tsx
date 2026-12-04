"use client";
import { motion } from "motion/react";

/** Re-mounts on every navigation, so each page eases in (enter-only: exit animations are unreliable in the App Router). */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}>
      {children}
    </motion.div>
  );
}
