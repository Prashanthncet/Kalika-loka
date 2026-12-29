"use client";
import { createContext, useContext, useId } from "react";

/* ───────────────────────── Akshara Loka art kit ─────────────────────────
 * Flat, editorial illustrations drawn from simple shapes. Every colour is a CSS custom property
 * (`--ka-*`) that maps onto the MUI palette variables, so the art follows light and dark mode.
 * A `data-tone` on the root re-maps the tokens for dark espresso tiles or accent tiles.
 * Motion is CSS only, and switched off under prefers-reduced-motion.
 */

import type { ArtTone } from "./names";

export type { ArtTone };

/** Token references used by every drawing. */
export const K = {
  ink: "var(--ka-ink)",
  ink2: "var(--ka-ink2)",
  ac: "var(--ka-ac)",
  ac2: "var(--ka-ac2)",
  sage: "var(--ka-sage)",
  sageSoft: "var(--ka-sage-soft)",
  blob: "var(--ka-blob)",
  paper: "var(--ka-paper)",
  surf: "var(--ka-surf)",
  sand: "var(--ka-sand)",
  line: "var(--ka-line)",
  gold: "var(--ka-gold)",
  plum: "var(--ka-plum)",
  blue: "var(--ka-blue)",
  bg: "var(--ka-bg)",
  /* object colours that stay the same in both modes */
  hair: "#22150f",
  esp: "#2a1a12",
  cream: "#fbf6ec",
  petal: "#fffaf0",
  board: "#23382d",
  wood: "#6b4428",
  tea: "#b8692f",
} as const;

export const KN_FONT = '"Noto Sans Kannada Variable", "Noto Sans Kannada", "Nirmala UI", "Tunga", sans-serif';
export const SERIF = '"Instrument Serif", Georgia, serif';
export const SANS = '"Geist Variable", system-ui, "Segoe UI", sans-serif';

const CSS = `
.ka-art{--ka-ink:var(--mui-palette-text-primary,#1b1511);--ka-ink2:var(--mui-palette-text-secondary,#5c5249);--ka-ac:var(--mui-palette-primary-main,#b45f2b);--ka-ac2:var(--mui-palette-primary-light,#e29358);--ka-sage:var(--mui-palette-sage-main,#4f7a5a);--ka-sage-soft:var(--mui-palette-sage-soft,#dfe8d9);--ka-blob:var(--mui-palette-primaryContainer-main,#f3dcc4);--ka-paper:var(--mui-palette-paperRaised,#fffdf9);--ka-surf:var(--mui-palette-surfaceContainer,#f1e9dc);--ka-sand:var(--mui-palette-surfaceContainerHigh,#ebe2d4);--ka-line:var(--mui-palette-divider,#e0d6c7);--ka-gold:var(--mui-palette-warning-main,#c58a1c);--ka-plum:#8a5a7a;--ka-blue:var(--mui-palette-info-main,#3f6e8c);--ka-bg:var(--mui-palette-background-default,#f4eee4);display:block;overflow:visible}
.ka-art[data-tone=espresso]{--ka-ink:#f4eee4;--ka-ink2:#cdbdaa;--ka-ac:#e29358;--ka-ac2:#f0b487;--ka-sage:#8fb998;--ka-sage-soft:#2c3b2e;--ka-blob:rgba(226,147,88,.14);--ka-paper:#3a2519;--ka-surf:rgba(244,238,228,.07);--ka-sand:#45301f;--ka-line:rgba(244,238,228,.18);--ka-gold:#e2b45a;--ka-bg:#24160f}
.ka-art[data-tone=accent]{--ka-ink:var(--mui-palette-primaryContainer-contrastText,#4a240c);--ka-blob:rgba(var(--mui-palette-primary-mainChannel,180 95 43) / .16);--ka-surf:rgba(var(--mui-palette-primary-mainChannel,180 95 43) / .1);--ka-line:rgba(var(--mui-palette-primary-mainChannel,180 95 43) / .3)}
.ka-art[data-tone=paper]{--ka-blob:var(--mui-palette-surfaceContainer,#f1e9dc)}
.ka-art .ka-fb{transform-box:fill-box;transform-origin:center}
.ka-art .ka-float{animation:ka-float 6.5s ease-in-out infinite}
.ka-art .ka-d1{animation-delay:-1.6s}.ka-art .ka-d2{animation-delay:-3.2s}.ka-art .ka-d3{animation-delay:-4.8s}
.ka-art .ka-slow{animation-duration:9s}
@keyframes ka-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.ka-art .ka-bob{animation:ka-bob 4.5s ease-in-out infinite}
@keyframes ka-bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(-2deg)}}
.ka-art .ka-blink{transform-box:fill-box;transform-origin:center;animation:ka-blink 5.5s infinite}
@keyframes ka-blink{0%,93%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.12)}}
.ka-art .ka-wave{transform-box:fill-box;transform-origin:0% 100%;animation:ka-wave 2.8s ease-in-out infinite}
@keyframes ka-wave{0%,55%,100%{transform:rotate(0)}65%{transform:rotate(-12deg)}75%{transform:rotate(6deg)}85%{transform:rotate(-8deg)}}
.ka-art .ka-sway{transform-box:fill-box;transform-origin:0% 50%;animation:ka-sway 3.2s ease-in-out infinite}
@keyframes ka-sway{0%,100%{transform:skewY(0) scaleX(1)}50%{transform:skewY(-6deg) scaleX(.92)}}
.ka-art .ka-eq{transform-box:fill-box;transform-origin:center;animation:ka-eq 1.3s ease-in-out infinite}
@keyframes ka-eq{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1)}}
.ka-art .ka-steam{animation:ka-steam 3.6s ease-in-out infinite;opacity:0}
@keyframes ka-steam{0%{transform:translateY(4px);opacity:0}30%{opacity:.7}100%{transform:translateY(-9px);opacity:0}}
.ka-art .ka-twinkle{transform-box:fill-box;transform-origin:center;animation:ka-twinkle 3.4s ease-in-out infinite}
@keyframes ka-twinkle{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.55);opacity:.45}}
.ka-art .ka-flicker{transform-box:fill-box;transform-origin:50% 100%;animation:ka-flicker 1.6s ease-in-out infinite}
@keyframes ka-flicker{0%,100%{transform:scale(1,1)}35%{transform:scale(.9,1.08)}70%{transform:scale(1.05,.94)}}
.ka-art .ka-talk{transform-box:fill-box;transform-origin:center;animation:ka-talk .42s ease-in-out infinite alternate}
@keyframes ka-talk{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
.ka-art .ka-ring{transform-box:fill-box;transform-origin:center;animation:ka-ring 2.6s ease-out infinite}
@keyframes ka-ring{0%{transform:scale(.7);opacity:.8}100%{transform:scale(1.35);opacity:0}}
.ka-art .ka-spin{animation:ka-spin 6s linear infinite}
@keyframes ka-spin{to{transform:rotate(360deg)}}
.ka-art .ka-flap{transform-box:fill-box;transform-origin:50% 100%;animation:ka-flap .5s ease-in-out infinite alternate}
@keyframes ka-flap{from{transform:scaleY(1)}to{transform:scaleY(.55)}}
.ka-art .ka-drop{animation:ka-drop 3s ease-in-out infinite}
@keyframes ka-drop{0%,100%{transform:translateY(-6px)}50%{transform:translateY(2px)}}
.ka-art .ka-fall{animation:ka-fall 5s linear infinite}
@keyframes ka-fall{0%{transform:translateY(-10px) rotate(0);opacity:0}15%{opacity:1}85%{opacity:1}100%{transform:translateY(24px) rotate(160deg);opacity:0}}
@media (prefers-reduced-motion: reduce){.ka-art,.ka-art *{animation:none!important}.ka-art .ka-steam,.ka-art .ka-fall{opacity:.6}}
`;

const IdCtx = createContext("ka");
/** Unique id prefix of the current drawing (for patterns and clip paths). */
export const useArtId = () => useContext(IdCtx);

/**
 * Root of every illustration. Scales to its container through the viewBox.
 * Decorative (aria-hidden) unless a `label` is given.
 */
export function ArtSvg({ viewBox, tone = "auto", label, children, className, style }: { viewBox: string; tone?: ArtTone; label?: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const id = "ka" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <>
      <style href="ka-art-kit" precedence="medium">
        {CSS}
      </style>
      <svg
        className={className ? `ka-art ${className}` : "ka-art"}
        data-tone={tone === "auto" ? undefined : tone}
        viewBox={viewBox}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        focusable="false"
        style={style}
      >
        <defs>
          <pattern id={`${id}-dots`} width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="1.2" cy="1.2" r=".7" fill={K.ink} opacity=".1" />
          </pattern>
          <pattern id={`${id}-hatch`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="4" stroke={K.ink} strokeWidth=".7" opacity=".12" />
          </pattern>
        </defs>
        <IdCtx.Provider value={id}>{children}</IdCtx.Provider>
      </svg>
    </>
  );
}

/* ───────────────────────── Shared shapes ───────────────────────── */

const BLOBS = [
  "M58 36C94 10 162 14 198 42C230 68 228 130 200 160C170 192 94 196 56 170C20 146 22 62 58 36Z",
  "M70 30C110 6 176 22 206 58C232 92 220 150 182 172C140 196 76 186 46 154C16 122 30 54 70 30Z",
  "M48 58C66 22 128 8 172 26C214 44 236 98 214 140C192 180 120 196 76 178C34 160 30 94 48 58Z",
  "M62 44C96 16 150 20 186 34C222 50 232 108 206 146C178 186 112 194 70 176C28 158 28 72 62 44Z",
];

/** Organic background blob with a halftone grain on top. 240×200 space; `v` picks a shape. */
export function Blob({ v = 0, fill = K.blob, transform }: { v?: number; fill?: string; transform?: string }) {
  const id = useArtId();
  const d = BLOBS[v % BLOBS.length];
  return (
    <g transform={transform}>
      <path d={d} fill={fill} />
      <path d={d} fill={`url(#${id}-dots)`} />
    </g>
  );
}

/** Blob whose `children` are clipped to its outline (people get cropped by the curve, like a window). */
export function BlobWindow({ v = 0, fill = K.blob, children }: { v?: number; fill?: string; children?: React.ReactNode }) {
  const id = useArtId();
  const d = BLOBS[v % BLOBS.length];
  return (
    <g>
      <clipPath id={`${id}-win${v}`}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={fill} />
      <g clipPath={`url(#${id}-win${v})`}>
        {children}
        <path d={d} fill={`url(#${id}-dots)`} />
      </g>
    </g>
  );
}

/** Four-point sparkle. */
export function Spark({ x, y, r = 5, fill = K.ac, className = "ka-twinkle", delay = 0 }: { x: number; y: number; r?: number; fill?: string; className?: string; delay?: number }) {
  const s = r * 0.28;
  return (
    <path
      className={className}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
      d={`M${x} ${y - r}Q${x + s} ${y - s} ${x + r} ${y}Q${x + s} ${y + s} ${x} ${y + r}Q${x - s} ${y + s} ${x - r} ${y}Q${x - s} ${y - s} ${x} ${y - r}Z`}
      fill={fill}
    />
  );
}

/** Jasmine (mallige) blossom. */
export function Jasmine({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.2" rx="2.6" ry="4.4" transform={`rotate(${a})`} fill={K.petal} stroke="#e8dcc6" strokeWidth=".5" />
      ))}
      <circle r="1.6" fill="#e8c35a" />
    </g>
  );
}

/** A sprig: stem, two leaves, three jasmine buds. */
export function JasmineSprig({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0C4 -10 4 -20 12 -28" stroke={K.sage} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M3 -10C-6 -12 -9 -19 -7 -22C0 -20 3 -15 3 -10Z" fill={K.sage} />
      <path d="M7 -19C14 -23 19 -19 19 -15C13 -14 9 -15 7 -19Z" fill={K.sage} opacity=".8" />
      <Jasmine x={13} y={-30} s={0.9} />
      <ellipse cx="-1" cy="-1" rx="2" ry="3.6" transform="rotate(-30 -1 -1)" fill={K.petal} stroke="#e8dcc6" strokeWidth=".5" />
      <Jasmine x={1} y={-17} s={0.55} rot={20} />
    </g>
  );
}

/** Mysuru-palace style cusped arch outline. Origin at bottom-left. */
export function Arch({ x, y, w, h, fill = K.surf, stroke = K.ac2, sw = 3, inner = true }: { x: number; y: number; w: number; h: number; fill?: string; stroke?: string; sw?: number; inner?: boolean }) {
  const top = y - h;
  const mid = x + w / 2;
  const shoulder = top + h * 0.38;
  const d = `M${x} ${y}V${shoulder}C${x} ${top + h * 0.16} ${x + w * 0.22} ${top + h * 0.1} ${x + w * 0.3} ${top + h * 0.08}C${x + w * 0.38} ${top + h * 0.06} ${mid - w * 0.06} ${top + h * 0.03} ${mid} ${top}C${mid + w * 0.06} ${top + h * 0.03} ${x + w * 0.62} ${top + h * 0.06} ${x + w * 0.7} ${top + h * 0.08}C${x + w * 0.78} ${top + h * 0.1} ${x + w} ${top + h * 0.16} ${x + w} ${shoulder}V${y}`;
  const iw = w * 0.74;
  const ix = x + (w - iw) / 2;
  const ih = h * 0.84;
  const itop = y - ih;
  const imid = ix + iw / 2;
  const di = `M${ix} ${y}V${itop + ih * 0.36}C${ix} ${itop + ih * 0.12} ${imid - iw * 0.2} ${itop + ih * 0.05} ${imid} ${itop}C${imid + iw * 0.2} ${itop + ih * 0.05} ${ix + iw} ${itop + ih * 0.12} ${ix + iw} ${itop + ih * 0.36}V${y}`;
  return (
    <g>
      <path d={d + "Z"} fill={fill} />
      <path d={d} fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      {inner && <path d={di} fill="none" stroke={stroke} strokeWidth={sw * 0.5} opacity=".55" />}
      <circle cx={mid} cy={top - 4} r={sw * 0.9} fill={stroke} />
    </g>
  );
}

/** Cutting-chai glass with steam. Origin at the base centre. */
export function Chai({ x, y, s = 1, steam = true }: { x: number; y: number; s?: number; steam?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {steam && (
        <g fill="none" stroke={K.ink2} strokeWidth="1.4" strokeLinecap="round" opacity=".7">
          <path className="ka-steam" d="M-3 -30C-6 -34 0 -37 -3 -42" />
          <path className="ka-steam" style={{ animationDelay: "-1.8s" }} d="M3 -31C0 -35 6 -38 3 -43" />
        </g>
      )}
      <path d="M-10 -26L-8 0H8L10 -26Z" fill={K.cream} opacity=".55" stroke={K.ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-9.4 -18L-8 0H8L9.4 -18Z" fill={K.tea} />
      <path d="M-9.4 -18H9.4" stroke="#e7c9a2" strokeWidth="1.6" />
      <path d="M-4 -24L-3.4 -2M2 -24L1.8 -2" stroke={K.ink} strokeWidth=".6" opacity=".35" />
      <path d="M-10 -26L-8 0H8L10 -26Z" fill="none" stroke={K.ink} strokeWidth="1.2" strokeLinejoin="round" />
    </g>
  );
}

/** Speech bubble; tail points to (tx, ty) from the bottom edge. */
export function Bubble({ x, y, w, h, tx, ty, fill = K.paper, stroke = K.ink, r = 12, children }: { x: number; y: number; w: number; h: number; tx: number; ty: number; fill?: string; stroke?: string; r?: number; children?: React.ReactNode }) {
  const bx = Math.min(Math.max(tx, x + r + 6), x + w - r - 12);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth="1.5" />
      <path d={`M${bx} ${y + h - 0.8}L${tx} ${ty}L${bx + 11} ${y + h - 0.8}`} fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
      <path d={`M${bx + 1} ${y + h - 0.8}H${bx + 10}`} stroke={fill} strokeWidth="2" />
      {children}
    </g>
  );
}

/** Kannada letter set in Noto Sans Kannada. */
export function Kn({ x, y, ch, size = 28, fill = K.ac, opacity = 1, className, anchor = "middle", weight = 600 }: { x: number; y: number; ch: string; size?: number; fill?: string; opacity?: number; className?: string; anchor?: "start" | "middle" | "end"; weight?: number }) {
  return (
    <text x={x} y={y} className={className} fontFamily={KN_FONT} fontSize={size} fontWeight={weight} fill={fill} opacity={opacity} textAnchor={anchor} lang="kn">
      {ch}
    </text>
  );
}

/** Serif italic word (Instrument Serif). */
export function Serif({ x, y, children, size = 18, fill = K.ink, anchor = "middle", opacity }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; opacity?: number }) {
  return (
    <text x={x} y={y} fontFamily={SERIF} fontStyle="italic" fontSize={size} fill={fill} textAnchor={anchor} opacity={opacity}>
      {children}
    </text>
  );
}

/** Sans label (Geist). */
export function Label({ x, y, children, size = 11, fill = K.ink, anchor = "middle", weight = 700, spacing }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number; spacing?: number }) {
  return (
    <text x={x} y={y} fontFamily={SANS} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} letterSpacing={spacing}>
      {children}
    </text>
  );
}

/** Soft ground shadow. */
export function Shadow({ cx, cy, rx, ry = 5 }: { cx: number; cy: number; rx: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={K.ink} opacity=".08" />;
}
