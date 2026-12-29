"use client";
import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import { PC, learnerNumber, type LearnerProfile } from "./theme";
import { Stub } from "./Card";

/** Bars drawn from the learner's id. Decorative: it is not a scannable code. */
function Bars({ seed, colour }: { seed: string; colour: string }) {
  let x = 0;
  const bars: { x: number; w: number }[] = [];
  for (const c of seed) {
    const v = parseInt(c, 16) || 0;
    for (const w of [1 + (v & 1), 1 + ((v >> 1) & 1) * 2]) {
      bars.push({ x, w });
      x += w + 1 + ((v >> 2) & 1);
    }
  }
  return (
    <svg viewBox={`0 0 ${x} 40`} preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y="0" width={b.w} height="40" style={{ fill: colour, transition: "fill 300ms" }} />
      ))}
    </svg>
  );
}

const BRUSH = 22;
const ENOUGH = 0.45;

/** Silver foil you rub off with a finger or the mouse. */
function Foil({ onCleared }: { onCleared: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d", { willReadFrequently: true });
    if (!c || !g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.offsetWidth;
    const h = c.offsetHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    g.scale(dpr, dpr);
    const silver = g.createLinearGradient(0, 0, w, h);
    ["#d9d9dd", "#f4f4f6", "#bfbfc6", "#eeeef1", "#c9c9cf"].forEach((col, i) => silver.addColorStop(i / 4, col));
    g.fillStyle = silver;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(60,60,70,.34)";
    g.font = "600 10px system-ui, sans-serif";
    const row = "SCRATCH · AKSHARA · ".repeat(6);
    for (let y = 18, i = 0; y < h; y += 24, i++) g.fillText(row, -((i * 37) % 90), y);
  }, []);

  function rub(e: React.PointerEvent<HTMLCanvasElement>, start: boolean) {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g || done.current) return;
    const r = c.getBoundingClientRect();
    const p = { x: ((e.clientX - r.left) / r.width) * c.offsetWidth, y: ((e.clientY - r.top) / r.height) * c.offsetHeight };
    const from = start || !last.current ? p : last.current;
    g.globalCompositeOperation = "destination-out";
    g.lineCap = "round";
    g.lineWidth = BRUSH * 2;
    g.beginPath();
    g.moveTo(from.x, from.y);
    g.lineTo(p.x + 0.01, p.y);
    g.stroke();
    last.current = p;
    if (++moves.current % 6 === 0) check();
  }

  function check() {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g || done.current) return;
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let total = 0;
    for (let i = 3; i < px.length; i += 4 * 23) {
      total++;
      if (px[i] < 40) clear++;
    }
    if (clear / total >= ENOUGH) {
      done.current = true;
      onCleared();
    }
  }

  return (
    <canvas
      ref={ref}
      data-testid="foil"
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", borderRadius: 10, touchAction: "none", cursor: "grab" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        rub(e, true);
      }}
      onPointerMove={(e) => e.buttons && rub(e, false)}
      onPointerUp={() => {
        last.current = null;
        check();
      }}
    />
  );
}

export type Stage = "scratch" | "scan" | "verified";

/** Back of the card: barcode under the foil, then the scan and the stamp. */
export default function CardBack({ user, stage, onCleared }: { user: LearnerProfile; stage: Stage; onCleared: () => void }) {
  const joined = new Date(user.joinedAt);
  const num = learnerNumber(user.id);
  const code = `AKL${joined.getUTCFullYear()}-${String(joined.getUTCMonth() + 1).padStart(2, "0")} ${num.slice(-8, -4)} ${num.slice(-4)}`;
  const green = stage !== "scratch";
  const corner = (pos: object, sides: object) => <Box aria-hidden sx={{ position: "absolute", width: 18, height: 18, borderColor: PC.green, borderStyle: "solid", borderWidth: 0, ...pos, ...sides }} />;
  return (
    <Box sx={{ display: "flex", width: "100%", height: "100%", borderRadius: "6cqw", overflow: "hidden", bgcolor: PC.card, boxShadow: `0 30px 60px -30px #000, inset 0 0 0 1px ${PC.cardEdge}` }}>
      <Box sx={{ flex: 1, minWidth: 0, position: "relative", m: "6cqw", mr: "4cqw" }}>
        <Box sx={{ position: "absolute", inset: "8% 6% 26%" }}>
          <Bars seed={user.id} colour={green ? PC.green : PC.cream} />
          {stage === "scan" && (
            <Box
              aria-hidden
              sx={{ position: "absolute", left: "-4%", right: "-4%", height: 3, bgcolor: PC.green, boxShadow: `0 0 18px 4px ${PC.green}`, animation: "al-scan 0.75s ease-in-out 2 alternate both", "@keyframes al-scan": { from: { top: "0%" }, to: { top: "100%" } } }}
            />
          )}
        </Box>
        <Code text={code} />
        {green && (
          <>
            {corner({ top: 0, left: 0 }, { borderTopWidth: 3, borderLeftWidth: 3 })}
            {corner({ top: 0, right: 0 }, { borderTopWidth: 3, borderRightWidth: 3 })}
            {corner({ bottom: 0, left: 0 }, { borderBottomWidth: 3, borderLeftWidth: 3 })}
            {corner({ bottom: 0, right: 0 }, { borderBottomWidth: 3, borderRightWidth: 3 })}
          </>
        )}
        {stage === "verified" && (
          <Box
            sx={{
              position: "absolute",
              left: "50%",
              top: "42%",
              px: "3cqw",
              py: "1cqw",
              border: `3px solid ${PC.green}`,
              borderRadius: "8px",
              bgcolor: PC.card,
              color: PC.green,
              fontWeight: 800,
              letterSpacing: "0.16em",
              fontSize: "clamp(15px, 6.4cqw, 26px)",
              whiteSpace: "nowrap",
              animation: "al-stamp 320ms cubic-bezier(.2,1.4,.4,1) both",
              "@keyframes al-stamp": { from: { transform: "translate(-50%,-50%) rotate(-8deg) scale(1.9)", opacity: 0 }, to: { transform: "translate(-50%,-50%) rotate(-8deg) scale(1)", opacity: 1 } },
            }}
          >
            VERIFIED
          </Box>
        )}
        {stage === "scratch" && <Foil onCleared={onCleared} />}
      </Box>
      <Stub />
    </Box>
  );
}

function Code({ text }: { text: string }) {
  return (
    <Box className="mono" sx={{ position: "absolute", left: 0, right: 0, bottom: "7%", textAlign: "center", color: PC.cream, fontSize: "clamp(10px, 3.3cqw, 13px)", letterSpacing: "0.12em", whiteSpace: "nowrap" }}>
      {text}
    </Box>
  );
}
