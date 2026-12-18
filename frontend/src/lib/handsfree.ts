"use client";
import { useEffect, useRef, useState } from "react";
import { stopSpeaking } from "@/components/ListenButton";
import { useMood } from "./mascot";
import { getPractice } from "./practice";

// Hands-free conversation: the browser listens all the time, sends what you said when you pause,
// and stops the tutor's voice the moment you start talking over it (barge-in).

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
const ctor = (): (new () => Rec) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export const handsFreeSupported = () => !!ctor();
export type HandsFreeStatus = "off" | "starting" | "listening" | "hearing" | "thinking" | "speaking";

const SILENCE_MS = 1400; // pause that ends your turn
const words = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, "").split(/\s+/).filter(Boolean);
/** True when what the microphone heard is mostly the tutor's own voice coming back from the speakers. */
export function isEcho(heard: string, tutor: string, threshold = 0.6) {
  const h = words(heard);
  if (!h.length) return false;
  const t = new Set(words(tutor));
  return h.filter((w) => t.has(w)).length / h.length >= threshold;
}

export function useHandsFree({ enabled, busy, lastReply, onUtterance, onFatal }: { enabled: boolean; busy: boolean; lastReply: string; onUtterance: (text: string) => void; onFatal: (message: string) => void }) {
  const mood = useMood();
  const [interim, setInterim] = useState("");
  const [live, setLive] = useState(false);
  const latest = useRef({ busy, lastReply, onUtterance, onFatal, talking: false });
  const endedAt = useRef(0); // when the tutor last stopped talking
  const wasTalking = useRef(false);
  useEffect(() => {
    latest.current = { busy, lastReply, onUtterance, onFatal, talking: mood === "talking" };
    if (wasTalking.current && mood !== "talking") endedAt.current = Date.now();
    wasTalking.current = mood === "talking";
  });

  useEffect(() => {
    const Ctor = ctor();
    if (!enabled || !Ctor) return;
    let stopped = false;
    let rec: Rec | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let again: ReturnType<typeof setTimeout> | undefined;
    let current = "";
    let base = 0; // results before this index were the tutor's own voice

    const submit = () => {
      const text = current.trim();
      if (!text) return;
      const L = latest.current;
      if (L.busy || L.talking) {
        timer = setTimeout(submit, 500); // wait until the tutor is free; nothing you said is lost
        return;
      }
      current = "";
      setInterim("");
      try {
        rec?.abort(); // a fresh session starts clean after every turn
      } catch {
        /* already stopped */
      }
      L.onUtterance(text);
    };

    const start = () => {
      if (stopped) return;
      const r = new Ctor();
      rec = r;
      r.lang = getPractice().accent;
      r.continuous = true;
      r.interimResults = true;
      base = 0;
      r.onstart = () => setLive(true);
      r.onresult = (e) => {
        const len = e.results.length;
        let text = "";
        for (let i = base; i < len; i++) text += e.results[i][0].transcript + " ";
        text = text.trim();
        if (!text) return;
        const L = latest.current;
        if (L.talking) {
          if (isEcho(text, L.lastReply)) return void (base = len, (current = ""), setInterim("")); // Lumi's own voice
          if (words(text).length < 2) return; // a cough or one stray word is not an interruption
          stopSpeaking(); // you started talking: Lumi stops and listens
        } else if (Date.now() - endedAt.current < 2500 && words(text).length >= 4 && isEcho(text, L.lastReply, 0.8)) {
          return void (base = len, (current = ""), setInterim("")); // the tail end of Lumi's voice, arriving late
        }
        current = text;
        setInterim(text);
        clearTimeout(timer);
        timer = setTimeout(submit, SILENCE_MS);
      };
      r.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          stopped = true;
          latest.current.onFatal("Microphone access was blocked. Allow it in your browser settings, then try again.");
        } else if (e.error === "network") {
          stopped = true;
          latest.current.onFatal("Voice conversation needs an internet connection (your browser's speech recognition is online).");
        } else if (e.error === "audio-capture") {
          stopped = true;
          latest.current.onFatal("No microphone was found.");
        }
        // no-speech / aborted: the session simply restarts
      };
      r.onend = () => {
        setLive(false);
        if (!stopped) again = setTimeout(start, 250);
      };
      try {
        r.start();
      } catch {
        again = setTimeout(start, 500);
      }
    };
    start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      clearTimeout(again);
      setLive(false);
      setInterim("");
      try {
        rec?.abort();
      } catch {
        /* already stopped */
      }
    };
  }, [enabled]);

  const status: HandsFreeStatus = !enabled ? "off" : busy ? "thinking" : mood === "talking" ? "speaking" : interim ? "hearing" : live ? "listening" : "starting";
  return { status, interim };
}
