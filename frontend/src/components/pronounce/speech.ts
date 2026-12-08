"use client";
import { getVoiceId, pickBrowserVoice, presetById } from "@/lib/voices";

export const hasSynthesis = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Speak with the browser's own voice at a chosen speed (drills need exact speed control). */
export function sayAt(text: string, rate: number, onEnd?: () => void) {
  if (!hasSynthesis()) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickBrowserVoice(presetById(getVoiceId()), "en");
  if (v) u.voice = v;
  u.lang = v?.lang ?? "en-IN";
  u.rate = rate;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
  return true;
}

export const stopSpeaking = () => hasSynthesis() && window.speechSynthesis.cancel();
