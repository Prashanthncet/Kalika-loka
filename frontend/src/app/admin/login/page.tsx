"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useColorScheme } from "@mui/material/styles";
import { api } from "@/lib/client";
import s from "./lamp.module.css";

// Fixed positions so server and client render the same (no hydration mismatch).
const STARS = [
  [8, 20], [14, 62], [20, 10], [12, 84], [26, 44], [32, 72], [6, 48], [40, 16],
  [46, 88], [52, 30], [18, 34], [36, 58], [60, 12], [66, 80], [28, 92], [48, 66],
  [10, 72], [22, 54], [58, 40], [70, 24], [16, 6], [38, 4], [54, 94], [64, 54],
];
const FLIES = [
  [52, 30], [66, 44], [44, 58], [70, 22], [58, 68], [48, 40],
];

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="19" height="19">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}
function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}

export default function Page() {
  const router = useRouter();
  const { mode, systemMode, setMode } = useColorScheme();
  const resolved = (mode === "system" ? systemMode : mode) ?? "dark";
  const [on, setOn] = useState(true);
  const [pull, setPull] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pullCord() {
    setPull(true);
    window.setTimeout(() => setPull(false), 760);
    setOn((v) => !v);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData(e.currentTarget);
      await api("/admin/auth/login", { method: "POST", json: { username: fd.get("username"), password: fd.get("password") } });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.room} data-on={on ? "true" : "false"} data-mode={resolved}>
      <title>Sign in · Admin</title>
      <button type="button" className={s.toggle} onClick={() => setMode(resolved === "dark" ? "light" : "dark")} aria-label={resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
        {resolved === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>
      <div className={s.window} aria-hidden />
      <div className={s.stars} aria-hidden>
        {STARS.map(([top, left], i) => (
          <span key={i} className={s.star} style={{ top: `${top}%`, left: `${left}%`, animationDelay: `${(i % 7) * 0.4}s` }} />
        ))}
      </div>
      <div className={s.stars} aria-hidden>
        {FLIES.map(([top, left], i) => (
          <span key={i} className={s.fly} style={{ top: `${top}%`, left: `${left}%`, animationDelay: `${i * 1.1}s`, animationDuration: `${7 + i}s` }} />
        ))}
      </div>

      {/* lamp */}
      <div className={s.stage}>
        <div className={s.bloom} aria-hidden />
        <div className={s.cone} aria-hidden />
        <button type="button" className={s.lampBtn} onClick={pullCord} aria-label={on ? "Turn the lamp off" : "Turn the lamp on"}>
          <svg className={s.lamp} viewBox="0 0 220 440" aria-hidden>
            <defs>
              <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2a2f3a" />
                <stop offset="1" stopColor="#12151c" />
              </linearGradient>
              <linearGradient id="stem" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#0d0f14" />
                <stop offset="0.5" stopColor="#262b35" />
                <stop offset="1" stopColor="#0d0f14" />
              </linearGradient>
            </defs>
            {/* base */}
            <ellipse cx="110" cy="424" rx="50" ry="11" fill="#0c0e13" />
            <ellipse cx="110" cy="420" rx="44" ry="8" fill="#20252f" />
            <rect x="92" y="416" width="36" height="5" rx="2.5" fill="#e4b24e" opacity="0.5" />
            {/* stem */}
            <rect x="105" y="172" width="10" height="248" rx="5" fill="url(#stem)" />
            {/* shade */}
            <path d="M46 172 A64 60 0 0 1 174 172 Z" fill="url(#shade)" />
            <ellipse cx="110" cy="172" rx="64" ry="10" fill="#0e1117" />
            <ellipse cx="110" cy="171" rx="54" ry="6" className={s.bulb} />
            {/* top knob */}
            <circle cx="110" cy="110" r="6" className={s.bulb} />
            {/* pull cord */}
            <g className={`${s.cord} ${pull ? s.cordPull : ""}`}>
              <line x1="140" y1="176" x2="140" y2="236" stroke="rgba(255,255,255,0.3)" strokeWidth="1.6" />
              <circle cx="140" cy="245" r="8.5" className={s.bead} />
              <circle cx="140" cy="245" r="3.5" fill="rgba(0,0,0,0.18)" />
            </g>
          </svg>
        </button>
        <div className={s.hint}>Pull the cord to {on ? "dim" : "light"} the room</div>
      </div>

      {/* sign-in card */}
      <form className={s.card} onSubmit={submit}>
        <div className={`${s.mark} ${s.rise}`} style={{ animationDelay: "0.12s" }}>
          <span className={s.markBadge}>A</span>
          <div>
            <div className={s.brand}>Akshara Loka</div>
            <div className={s.brandSub}>Admin console</div>
          </div>
        </div>
        <h1 className={`${s.title} ${s.rise}`} style={{ animationDelay: "0.18s" }}>
          Welcome back
        </h1>
        <p className={`${s.sub} ${s.rise}`} style={{ animationDelay: "0.24s" }}>
          Sign in to continue — staff only.
        </p>

        {error && <div className={s.error}>{error}</div>}

        <label className={`${s.field} ${s.rise}`} style={{ animationDelay: "0.3s" }}>
          <PersonIcon />
          <input name="username" type="text" placeholder="Username" autoComplete="username" autoFocus required />
        </label>
        <label className={`${s.field} ${s.rise}`} style={{ animationDelay: "0.36s" }}>
          <LockIcon />
          <input name="password" type={show ? "text" : "password"} placeholder="Password" autoComplete="current-password" required />
          <button type="button" className={s.eye} onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
            <EyeIcon off={show} />
          </button>
        </label>

        <div className={`${s.row} ${s.rise}`} style={{ animationDelay: "0.42s" }}>
          <label className={s.check}>
            <input type="checkbox" name="remember" defaultChecked />
            Remember me
          </label>
        </div>

        <button type="submit" className={`${s.submit} ${s.rise}`} style={{ animationDelay: "0.48s" }} disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>

        <p className={`${s.foot} ${s.rise}`} style={{ animationDelay: "0.54s" }}>
          Teachers and administrators only.
        </p>
      </form>
    </div>
  );
}
