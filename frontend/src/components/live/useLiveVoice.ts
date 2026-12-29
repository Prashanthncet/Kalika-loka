"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { speak, stopSpeaking, waitUntilSilent } from "@/components/ListenButton";
import { useVoiceTurn, type VoiceLang } from "@/lib/voice";

/**
 * Shared "Live" conversation behaviour for Talk, Role-play, Tutor and the writing coach.
 *   useReplyVoice: the "Read replies aloud" setting + whether the tutor is speaking right now.
 *   useLiveVoice : the hands-free loop (listen -> you stop talking -> reply is written and read aloud -> listen again),
 *                  with language auto-detection, auto-stop when nobody speaks, and clear microphone problems.
 * Render it with <LiveDock/> (components/live/LiveDock.tsx).
 */

export type ReplyVoice = ReturnType<typeof useReplyVoice>;

export function useReplyVoice(storageKey: string) {
  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const onRef = useRef(true);
  useEffect(() => {
    const on = localStorage.getItem(storageKey) !== "off";
    onRef.current = on;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved preference once on mount
    setVoiceOn(on);
  }, [storageKey]);

  /** Read `text` aloud (resolves when finished). `force` reads even when "Read replies aloud" is off (Live mode). */
  const say = useCallback(async (text: string, force = false) => {
    if (!text || !(force || onRef.current)) return;
    setSpeaking(true);
    void speak(text, "en");
    await waitUntilSilent();
    setSpeaking(false);
  }, []);

  /** Cut the tutor off and hand the turn back to the learner. */
  const interrupt = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);

  const toggle = useCallback(() => {
    const v = !onRef.current;
    onRef.current = v;
    setVoiceOn(v);
    localStorage.setItem(storageKey, v ? "on" : "off");
    if (!v) {
      stopSpeaking();
      setSpeaking(false);
    }
  }, [storageKey]);

  return { voiceOn, speaking, setSpeaking, say, interrupt, toggle };
}

export type LiveVoiceOpts = {
  reply: ReplyVoice;
  /** One finished utterance (already transcribed). Send it to the tutor. */
  onFinal: (text: string, info: { language: VoiceLang; durationMs: number }) => void;
  /** The page is waiting for / streaming a reply, so do not listen yet. */
  busy: boolean;
  /** The learner already allowed microphone use (Profile, or the consent dialog earlier). */
  consented: boolean;
  /** Called after the consent dialog was accepted, so the page can remember it. */
  onConsented?: () => void;
  /** Spoken once when Live starts on an empty conversation (null = no greeting). */
  greeting?: string | null;
  /** Called when Live starts (for example to stop other audio). */
  onLiveStart?: () => void;
};

export type LiveVoice = ReturnType<typeof useLiveVoice>;

export function useLiveVoice({ reply, onFinal, busy, consented, onConsented, greeting, onLiveStart }: LiveVoiceOpts) {
  const [live, setLive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null); // why Live stopped by itself
  const [askConsent, setAskConsent] = useState(false);
  const wantLive = useRef(false);
  const liveRef = useRef(false);
  const idleRef = useRef<() => void>(() => {});
  const badCount = useRef(0); // consecutive understandings that came back empty or failed
  const latest = useRef({ onFinal, greeting, onLiveStart, onConsented });
  useEffect(() => {
    latest.current = { onFinal, greeting, onLiveStart, onConsented };
  });

  const voice = useVoiceTurn({
    onFinal: (t, info) => {
      badCount.current = 0;
      latest.current.onFinal(t, info);
    },
    onIdle: () => idleRef.current(),
  });
  useEffect(() => {
    liveRef.current = live;
  }, [live]);

  const endLive = useCallback(() => {
    setLive(false);
    voice.abort();
    reply.interrupt();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- voice.abort and reply.interrupt are stable
  }, []);

  // The Live loop: whenever nothing is happening, start listening again.
  useEffect(() => {
    if (!live) return;
    if (voice.error) {
      if (/permission|denied|not allowed|not supported|microphone|not found/i.test(voice.error)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- a real microphone problem ends the hands-free chat
        setLive(false);
        return;
      }
      badCount.current += 1;
      voice.setError(null);
      if (badCount.current >= 3) {
        badCount.current = 0;
        setNotice("I could not hear you clearly. Check your microphone and tap Live to try again.");
        endLive();
        return;
      }
    }
    if (voice.listening || voice.speaking || voice.transcribing || busy || reply.speaking) return;
    const id = setTimeout(() => void voice.start(), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- endLive is stable; voice is read each render
  }, [live, voice, busy, reply.speaking]);

  // Nobody spoke for a while: stop by ourselves instead of listening forever.
  useEffect(() => {
    idleRef.current = () => {
      if (!liveRef.current) return;
      setNotice("I paused because it was quiet. Tap Live when you want to continue.");
      endLive();
    };
  });
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 12_000);
    return () => clearTimeout(id);
  }, [notice]);
  // A hidden tab for over a minute also ends Live.
  useEffect(() => {
    if (!live) return;
    let id: ReturnType<typeof setTimeout> | undefined;
    const onVis = () => {
      clearTimeout(id);
      if (document.hidden)
        id = setTimeout(() => {
          setNotice("I paused because the tab was in the background. Tap Live when you want to continue.");
          endLive();
        }, 60_000);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(id);
    };
  }, [live, endLive]);

  const startLive = useCallback(
    async (granted = false) => {
      if (!consented && !granted) {
        wantLive.current = true;
        return setAskConsent(true);
      }
      stopSpeaking();
      setNotice(null);
      badCount.current = 0;
      latest.current.onLiveStart?.();
      setLive(true);
      const hi = latest.current.greeting;
      if (hi) await reply.say(hi, true);
    },
    [consented, reply],
  );

  /** The small mic button: record one message, then it is sent. */
  const micClick = useCallback(() => {
    if (voice.listening) return voice.stop();
    if (!consented) return setAskConsent(true);
    stopSpeaking();
    void voice.start();
  }, [voice, consented]);

  const consentAllowed = useCallback(() => {
    latest.current.onConsented?.();
    setAskConsent(false);
    if (wantLive.current) {
      wantLive.current = false;
      void startLive(true);
    } else void voice.start();
  }, [startLive, voice]);

  const placeholder = voice.transcribing ? "Understanding you…" : voice.listening ? "Listening…" : "Say or type anything";
  const status = reply.speaking ? "Akshara is speaking" : busy ? "Thinking" : voice.transcribing ? "Understanding…" : voice.speaking ? "Hearing you" : voice.listening ? "Listening" : "Getting ready";
  const hint = voice.transcribing ? "Understanding you…" : voice.listening && !voice.speaking ? "Speak in English, ಕನ್ನಡ or తెలుగు" : reply.speaking || busy ? "Hands-free chat is on" : "Just start talking";

  return { voice, live, liveRef, notice, setNotice, askConsent, setAskConsent, startLive, endLive, micClick, consentAllowed, placeholder, status, hint };
}
