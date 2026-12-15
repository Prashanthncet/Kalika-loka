"use client";
import { useSyncExternalStore } from "react";

// Learner's practice preferences, kept on this device only (localStorage).
export const FOCUS_OPTIONS = [
  { id: "conversation", label: "Conversation partner" },
  { id: "grammar", label: "Grammar coach" },
  { id: "pronunciation", label: "Clear speech coach" },
  { id: "vocabulary", label: "Vocabulary builder" },
  { id: "fluency", label: "Fluency coach" },
] as const;
export const STYLE_OPTIONS = [
  { id: "gentle", label: "Gentle and encouraging" },
  { id: "detailed", label: "Detailed" },
  { id: "immediate", label: "Immediate correction" },
  { id: "summary", label: "At the end of the session" },
] as const;
export const ACCENT_OPTIONS = [
  { id: "en-IN", label: "English (India)" },
  { id: "en-US", label: "English (US)" },
  { id: "en-GB", label: "English (UK)" },
  { id: "en-AU", label: "English (Australia)" },
  { id: "en-CA", label: "English (Canada)" },
] as const;
export const LENGTH_OPTIONS = [5, 10, 15, 30, 0] as const; // 0 = no limit

export type Practice = {
  focus: (typeof FOCUS_OPTIONS)[number]["id"];
  style: (typeof STYLE_OPTIONS)[number]["id"];
  accent: (typeof ACCENT_OPTIONS)[number]["id"];
  minutes: (typeof LENGTH_OPTIONS)[number];
  muted: boolean;
  micId: string;
  dock: boolean; // show the Lumi companion on large screens
};
const DEFAULTS: Practice = { focus: "conversation", style: "gentle", accent: "en-IN", minutes: 10, muted: false, micId: "", dock: true };
const KEY = "et_practice";
const EVENT = "et-practice";

let cache: { raw: string | null; value: Practice } | null = null;
export function getPractice(): Practice {
  if (typeof window === "undefined") return DEFAULTS;
  const raw = localStorage.getItem(KEY);
  if (cache && cache.raw === raw) return cache.value; // stable reference for useSyncExternalStore
  let value = DEFAULTS;
  try {
    value = { ...DEFAULTS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    /* corrupted value: use defaults */
  }
  cache = { raw, value };
  return value;
}
export function setPractice(patch: Partial<Practice>) {
  localStorage.setItem(KEY, JSON.stringify({ ...getPractice(), ...patch }));
  window.dispatchEvent(new Event(EVENT));
}
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
export const usePractice = () => useSyncExternalStore(subscribe, getPractice, () => DEFAULTS);
