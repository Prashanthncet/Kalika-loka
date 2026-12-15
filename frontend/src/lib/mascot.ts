"use client";
import { useEffect, useSyncExternalStore } from "react";

// Lumi's mood is shared app-wide, so the owl reacts to what the app is doing:
// listening while you record, thinking while the tutor works, talking while it speaks, happy on a win.
export type Mood = "idle" | "listening" | "thinking" | "talking" | "happy";

let mood: Mood = "idle";
let talking = false; // kept apart from `mood`, so a finishing "thinking" can never cancel speech
let happyTimer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function setMood(m: Mood) {
  if (m === mood) return;
  mood = m;
  emit();
}
/** Lumi is speaking out loud (set by text-to-speech). Wins over every other mood while true. */
export function setTalking(v: boolean) {
  if (v === talking) return;
  talking = v;
  emit();
}
/** Quick celebration; returns to idle by itself. */
export function cheer(ms = 2600) {
  clearTimeout(happyTimer);
  setMood("happy");
  happyTimer = setTimeout(() => setMood("idle"), ms);
}
export const useMood = () =>
  useSyncExternalStore(
    (cb) => (subs.add(cb), () => void subs.delete(cb)),
    () => (talking ? "talking" : mood),
    () => "idle" as Mood,
  );
/** Holds a mood while `m` is set (e.g. `useMascotMood(busy ? "thinking" : null)`). */
export function useMascotMood(m: Mood | null) {
  useEffect(() => {
    if (!m) return;
    setMood(m);
    return () => setMood("idle");
  }, [m]);
}
