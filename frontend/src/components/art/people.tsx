"use client";
import { K } from "./core";

/* Friendly flat people, composed from a handful of shapes. Head centre is (0,0), head radius ~14;
 * the bust runs down to y≈52. Place with `x, y, s` (translate + scale). */

export const SKIN = { wheat: "#d4a074", honey: "#c08457", caramel: "#a96c45", cocoa: "#8a5636", deep: "#6e4129" } as const;

export type Hair = "short" | "wavy" | "curly" | "bun" | "braid" | "long" | "ponytail";
export type Mouth = "smile" | "open" | "talk" | "o" | "grin";

export type PersonLook = {
  skin?: string;
  hair?: Hair;
  hairColor?: string;
  top?: string;
  /** Collar style of the top. */
  collar?: "v" | "shirt" | "round" | "saree";
  trim?: string;
  glasses?: "round" | "square";
  bindi?: boolean;
  jasmine?: boolean;
  earrings?: boolean;
  beard?: boolean;
  mouth?: Mouth;
  headphones?: boolean;
  /** Raised arm: wave, point or cheer (both arms). */
  arm?: "wave" | "point" | "cheer" | "book";
  strap?: string;
};

function darker(skin: string) {
  return `color-mix(in srgb, ${skin} 78%, #3a1d10)`;
}

function HairBack({ hair, c }: { hair: Hair; c: string }) {
  switch (hair) {
    case "bun":
      return <circle cx="7" cy="-15" r="7.5" fill={c} />;
    case "braid":
      return (
        <g fill={c}>
          <path d="M-14 0C-16 -12 -10 -17 0 -17C10 -17 16 -12 14 0V10H-14Z" />
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={11 + i * 0.8} cy={14 + i * 6.2} rx={3.8 - i * 0.25} ry="3.6" />
          ))}
          <path d="M13 44L16 50L10 49Z" />
        </g>
      );
    case "long":
      return <path d="M-15 -2C-18 16 -18 30 -14 38H14C18 30 18 16 15 -2Z" fill={c} />;
    case "ponytail":
      return <path d="M10 -14C22 -14 24 2 20 16C19 8 16 0 10 -4Z" fill={c} />;
    case "curly":
      return (
        <g fill={c}>
          {[
            [-13, -6, 6],
            [-9, -14, 6.5],
            [0, -17, 7],
            [9, -14, 6.5],
            [13, -6, 6],
          ].map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

function HairFront({ hair, c }: { hair: Hair; c: string }) {
  switch (hair) {
    case "short":
      return <path d="M-14 -1C-15 -13 -7 -19 1 -18.5C10 -18 15 -12 14 -1C12 -7 8 -10 3 -10.5C-2 -11 -6 -8 -9 -10C-11 -7 -13 -5 -14 -1Z" fill={c} />;
    case "wavy":
      return <path d="M-14 0C-16 -13 -8 -20 0 -19.5C9 -19.5 16 -13 14 0C13 -5 11 -8 8 -9C6 -7 3 -6 0 -8C-3 -6 -6 -6 -8 -8C-11 -6 -13 -3 -14 0Z" fill={c} />;
    case "curly":
      return (
        <g fill={c}>
          <circle cx="-8" cy="-10" r="5.5" />
          <circle cx="0" cy="-12" r="5.5" />
          <circle cx="8" cy="-10" r="5.5" />
        </g>
      );
    case "ponytail":
      return <path d="M-14 1C-15 -12 -7 -18 0 -18C8 -18 15 -12 14 1C11 -6 7 -11 -1 -11C-6 -10 -11 -6 -14 1Z" fill={c} />;
    default:
      // centre-parted (bun, braid, long)
      return <path d="M-14.5 3C-15.5 -12 -7 -18 0 -18C7 -18 15.5 -12 14.5 3C13 -6 7 -11 0.5 -12C-1 -9 -5 -7 -9 -6C-12 -4 -13.5 -1 -14.5 3Z" fill={c} />;
  }
}

function MouthShape({ m }: { m: Mouth }) {
  const lip = "#6b2b1a";
  switch (m) {
    case "open":
      return <path d="M-4.2 6.5Q0 13 4.2 6.5Z" fill={lip} />;
    case "talk":
      return <ellipse className="ka-talk" cx="0" cy="8.3" rx="3" ry="2.4" fill={lip} />;
    case "o":
      return <ellipse cx="0" cy="8.4" rx="2.1" ry="2.6" fill={lip} />;
    case "grin":
      return (
        <g>
          <path d="M-5 6Q0 13.5 5 6Z" fill={lip} />
          <path d="M-4 6.6Q0 8.2 4 6.6" fill="none" stroke="#fff" strokeWidth="1.1" />
        </g>
      );
    default:
      return <path d="M-4 7Q0 10.6 4 7" fill="none" stroke={lip} strokeWidth="1.5" strokeLinecap="round" />;
  }
}

/** Just the head (with hair, face and accessories). */
export function Head({ look }: { look: PersonLook }) {
  const skin = look.skin ?? SKIN.honey;
  const hc = look.hairColor ?? K.hair;
  const hair = look.hair ?? "short";
  return (
    <g>
      <HairBack hair={hair} c={hc} />
      <circle cx="-13.2" cy="2.5" r="3.2" fill={skin} />
      <circle cx="13.2" cy="2.5" r="3.2" fill={skin} />
      <ellipse cx="0" cy="0" rx="13.2" ry="15" fill={skin} />
      {look.beard && <path d="M-12.5 3C-12 13 -6 15.5 0 15.5C6 15.5 12 13 12.5 3C10 9 6 11 0 11C-6 11 -10 9 -12.5 3Z" fill={hc} opacity=".85" />}
      <HairFront hair={hair} c={hc} />
      {look.jasmine && (
        <g>
          {[
            [-12.5, -9],
            [-14, -5],
            [-14.6, -1],
          ].map(([x, y]) => (
            <circle key={y} cx={x} cy={y} r="1.9" fill={K.petal} stroke="#e3d6bf" strokeWidth=".5" />
          ))}
        </g>
      )}
      {/* brows */}
      <path d="M-7.6 -4.4Q-5 -6 -2.6 -4.6M2.6 -4.6Q5 -6 7.6 -4.4" stroke={hc} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {/* eyes */}
      <ellipse className="ka-blink" cx="-5" cy="0.6" rx="1.6" ry="2" fill="#1b1511" />
      <ellipse className="ka-blink" cx="5" cy="0.6" rx="1.6" ry="2" fill="#1b1511" />
      {/* nose + cheeks */}
      <path d="M0.4 1.5Q1.8 4.8 -0.6 5.2" stroke={darker(skin)} strokeWidth="1.1" fill="none" strokeLinecap="round" />
      <circle cx="-7.6" cy="5" r="2.2" fill="#e07a4f" opacity=".28" />
      <circle cx="7.6" cy="5" r="2.2" fill="#e07a4f" opacity=".28" />
      <MouthShape m={look.mouth ?? "smile"} />
      {look.bindi && <circle cx="0" cy="-5.6" r="1.05" fill="#b3261e" />}
      {look.glasses === "round" && (
        <g fill="none" stroke="#1b1511" strokeWidth="1.15">
          <circle cx="-5" cy="0.8" r="4.3" />
          <circle cx="5" cy="0.8" r="4.3" />
          <path d="M-0.8 0.4Q0 -0.4 0.8 0.4M-9.3 0.2L-12.6 -0.8M9.3 0.2L12.6 -0.8" />
        </g>
      )}
      {look.glasses === "square" && (
        <g fill="none" stroke="#1b1511" strokeWidth="1.2">
          <rect x="-9.6" y="-2.6" width="8.4" height="6.6" rx="2" />
          <rect x="1.2" y="-2.6" width="8.4" height="6.6" rx="2" />
          <path d="M-1.2 0H1.2M-9.6 -0.6L-12.6 -1.2M9.6 -0.6L12.6 -1.2" />
        </g>
      )}
      {look.earrings && (
        <g fill={K.gold}>
          <path d="M-14.6 5.6L-12.4 5.6L-11.6 9.4L-15.4 9.4Z" />
          <circle cx="-13.5" cy="10.6" r="1.1" />
          <path d="M12.4 5.6L14.6 5.6L15.4 9.4L11.6 9.4Z" />
          <circle cx="13.5" cy="10.6" r="1.1" />
        </g>
      )}
      {look.headphones && (
        <g>
          <path d="M-15 0C-16 -22 16 -22 15 0" fill="none" stroke={K.esp} strokeWidth="3" strokeLinecap="round" />
          <rect x="-18.5" y="-3.5" width="6.5" height="11" rx="3" fill={K.ac} />
          <rect x="12" y="-3.5" width="6.5" height="11" rx="3" fill={K.ac} />
        </g>
      )}
    </g>
  );
}

/** Head-and-shoulders person. */
export function Person({ x = 0, y = 0, s = 1, look, flip }: { x?: number; y?: number; s?: number; look: PersonLook; flip?: boolean }) {
  const skin = look.skin ?? SKIN.honey;
  const top = look.top ?? K.sage;
  const collar = look.collar ?? "v";
  const arm = look.arm;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {/* raised arm behind the body */}
      {arm === "wave" && (
        <g className="ka-wave">
          <path d="M18 34C27 26 31 16 31 4" stroke={top} strokeWidth="8" strokeLinecap="round" fill="none" />
          <circle cx="31" cy="0" r="4.8" fill={skin} />
        </g>
      )}
      {arm === "point" && (
        <g>
          <path d="M18 34C28 30 34 22 38 12" stroke={top} strokeWidth="8" strokeLinecap="round" fill="none" />
          <circle cx="39" cy="9" r="4.6" fill={skin} />
          <path d="M40 6L46 -2" stroke={skin} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
      {arm === "cheer" && (
        <g>
          <g className="ka-wave">
            <path d="M18 34C26 26 30 14 30 0" stroke={top} strokeWidth="8" strokeLinecap="round" fill="none" />
            <circle cx="30" cy="-4" r="4.8" fill={skin} />
          </g>
          <path d="M-18 34C-26 26 -30 14 -30 0" stroke={top} strokeWidth="8" strokeLinecap="round" fill="none" />
          <circle cx="-30" cy="-4" r="4.8" fill={skin} />
        </g>
      )}
      <rect x="-5" y="10" width="10" height="13" rx="3" fill={skin} />
      <rect x="-5" y="10" width="10" height="6" fill={darker(skin)} opacity=".45" />
      <path d="M-27 74C-27 32 -17 22 0 22C17 22 27 32 27 74Z" fill={top} />
      {collar === "v" && <path d="M-6 22.4L0 31L6 22.4Z" fill={skin} />}
      {collar === "round" && <path d="M-7 22.6Q0 29 7 22.6Z" fill={skin} />}
      {collar === "shirt" && (
        <g>
          <path d="M-6 22.4L0 30L6 22.4Z" fill={skin} />
          <path d="M-8 22L0 30L-3 34L-10 25Z M8 22L0 30L3 34L10 25Z" fill={look.trim ?? K.cream} opacity=".9" />
          <path d="M0 31V74" stroke={look.trim ?? K.cream} strokeWidth="1" opacity=".5" />
        </g>
      )}
      {collar === "saree" && (
        <g>
          <path d="M-7 22.6Q0 29 7 22.6Z" fill={skin} />
          <path d="M8 22.5C2 32 -10 46 -20 74H-9C-2 50 8 34 14 25Z" fill={look.trim ?? K.gold} />
          <path d="M10 24C3 34 -6 48 -14 74" stroke={K.cream} strokeWidth=".8" fill="none" strokeDasharray="1.5 2" opacity=".8" />
        </g>
      )}
      {look.strap && <path d="M-14 25C-10 36 -10 54 -12 74" stroke={look.strap} strokeWidth="4" fill="none" strokeLinecap="round" />}
      {arm === "book" && (
        <g>
          <path d="M-14 40L0 44L14 40L14 52L0 56L-14 52Z" fill={K.paper} stroke={K.ink} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M0 44V56" stroke={K.ink} strokeWidth="1" />
          <circle cx="-16" cy="47" r="4.4" fill={skin} />
          <circle cx="16" cy="47" r="4.4" fill={skin} />
        </g>
      )}
      <g transform={flip ? "scale(-1 1)" : undefined}>
        <Head look={look} />
      </g>
    </g>
  );
}

/** The classroom cast and a few campus regulars, ready to place. */
export const CAST_LOOKS = {
  kavya: { skin: SKIN.caramel, hair: "bun", top: "#9e4a22", collar: "saree", trim: "#d9a441", bindi: true, earrings: true, jasmine: true, glasses: "round" },
  arjun: { skin: SKIN.cocoa, hair: "wavy", top: "#4f7a5a", collar: "shirt", trim: "#e6efe0" },
  meera: { skin: SKIN.honey, hair: "braid", top: "#8a5a7a", collar: "round", jasmine: true, earrings: true },
  rohan: { skin: SKIN.caramel, hair: "curly", top: "#4d6584", collar: "shirt", trim: "#dbe5ef", glasses: "square" },
} satisfies Record<string, PersonLook>;
