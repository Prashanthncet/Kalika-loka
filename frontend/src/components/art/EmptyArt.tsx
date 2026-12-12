"use client";
import { Arch, ArtSvg, BlobWindow, Bubble, Jasmine, JasmineSprig, K, Kn, Serif, Shadow, Spark, useArtId } from "./core";
import { CAST_LOOKS, Person, SKIN } from "./people";

import type { EmptyKind } from "./names";

export type { EmptyKind };

/**
 * State illustrations: `empty` (nothing yet), `offline` (backend not reachable), `success` (done)
 * and `welcome` (onboarding hero, wide). Decorative unless `label` is given.
 */
export function EmptyArt({ kind, label }: { kind: EmptyKind; label?: string }) {
  if (kind === "welcome")
    return (
      <ArtSvg viewBox="0 0 480 240" label={label}>
        <Welcome />
      </ArtSvg>
    );
  const Draw = kind === "empty" ? Empty : kind === "offline" ? Offline : Success;
  return (
    <ArtSvg viewBox="0 0 240 180" label={label}>
      <Draw />
    </ArtSvg>
  );
}

function Empty() {
  return (
    <g>
      <ellipse cx="120" cy="96" rx="96" ry="70" fill={K.blob} />
      <Shadow cx={120} cy={150} rx={78} ry={6} />
      <g className="ka-float ka-slow">
        <path d="M120 140C100 130 70 130 46 136V64C70 58 100 58 120 68Z" fill={K.paper} stroke={K.ink} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M120 140C140 130 170 130 194 136V64C170 58 140 58 120 68Z" fill={K.paper} stroke={K.ink} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M120 68V140" stroke={K.ink} strokeWidth="1.2" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} stroke={K.line} strokeWidth="1.3">
            <path d={`M56 ${84 + i * 13}C76 ${80 + i * 13} 96 ${80 + i * 13} 112 ${86 + i * 13}`} fill="none" />
            <path d={`M128 ${86 + i * 13}C144 ${80 + i * 13} 164 ${80 + i * 13} 184 ${84 + i * 13}`} fill="none" />
          </g>
        ))}
      </g>
      <g transform="rotate(-28 160 40)">
        <rect x="126" y="34" width="62" height="10" rx="5" fill={K.ac} />
        <rect x="178" y="34" width="10" height="10" rx="3" fill={K.ac2} />
        <path d="M126 34L114 39L126 44Z" fill={K.sand} />
        <path d="M114 39L118 37.4V40.6Z" fill={K.ink} />
      </g>
      <Kn x={56} y={44} ch="ಅ" size={28} opacity={0.3} className="ka-float ka-d1" />
      <Jasmine x={200} y={148} s={1.2} />
      <Spark x={206} y={40} r={5} />
    </g>
  );
}

function Offline() {
  return (
    <g>
      <ellipse cx="120" cy="96" rx="100" ry="70" fill={K.blob} />
      {/* cable from the left with a plug */}
      <path d="M-4 140C30 140 40 104 70 98" fill="none" stroke={K.ink} strokeWidth="4" strokeLinecap="round" />
      <g className="ka-float">
        <g transform="rotate(-12 86 96)">
          <rect x="68" y="84" width="34" height="26" rx="7" fill={K.ac} />
          <rect x="102" y="88" width="12" height="4" rx="2" fill={K.ink} />
          <rect x="102" y="101" width="12" height="4" rx="2" fill={K.ink} />
        </g>
      </g>
      {/* socket on the right */}
      <g className="ka-float ka-d2">
        <rect x="146" y="70" width="52" height="56" rx="12" fill={K.paper} stroke={K.ink} strokeWidth="1.8" />
        <rect x="160" y="88" width="4" height="12" rx="2" fill={K.ink} />
        <rect x="180" y="88" width="4" height="12" rx="2" fill={K.ink} />
        <path d="M164 112Q172 108 180 112" stroke={K.ink} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
      {/* little spark gap */}
      <g stroke={K.ac2} strokeWidth="2.4" strokeLinecap="round" className="ka-twinkle">
        <path d="M128 76l-4 -8M134 96h9M128 116l-4 8" />
      </g>
      <g className="ka-float ka-d1">
        <Serif x={196} y={54} size={18} fill={K.ink2}>
          z
        </Serif>
        <Serif x={208} y={42} size={14} fill={K.ink2}>
          z
        </Serif>
      </g>
      <Kn x={46} y={52} ch="ಕ" size={26} opacity={0.28} className="ka-float ka-d3" />
      <Spark x={30} y={92} r={4} fill={K.sage} />
    </g>
  );
}

function Success() {
  const confetti: [number, number, string, number][] = [
    [40, 34, K.ac, 0],
    [70, 18, K.sage, -1.2],
    [176, 22, K.gold, -2.1],
    [204, 46, K.ac2, -0.6],
    [26, 76, K.gold, -3.2],
    [214, 84, K.sage, -1.8],
  ];
  return (
    <g>
      <BlobWindow v={0}>
        <Person x={114} y={92} s={1.2} look={{ ...CAST_LOOKS.meera, arm: "cheer", mouth: "grin" }} />
      </BlobWindow>
      {confetti.map(([x, y, c, d], i) => (
        <g key={i} className="ka-fall" style={{ animationDelay: `${d}s` }}>
          <rect x={x} y={y} width="6" height="10" rx="1.5" fill={c} transform={`rotate(${i * 37} ${x + 3} ${y + 5})`} />
        </g>
      ))}
      <g className="ka-float">
        <circle cx="186" cy="134" r="24" fill={K.sage} />
        <circle cx="186" cy="134" r="24" fill="none" stroke={K.paper} strokeWidth="2" strokeDasharray="3 4" opacity=".7" />
        <path d="M175 134L183 142L198 126" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <JasmineSprig x={36} y={168} s={1} rot={-10} />
      <Spark x={150} y={22} r={6} />
    </g>
  );
}

/** Onboarding hero: a Mysuru-style college gate at golden hour, a bus, and three friends. */
function Welcome() {
  const id = useArtId();
  const garland = (x0: number, x1: number, y: number, sag: number) => {
    const n = 11;
    return Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      const x = x0 + (x1 - x0) * t;
      const yy = y + Math.sin(Math.PI * t) * sag;
      return <circle key={i} cx={x} cy={yy} r="2.6" fill={i % 3 === 1 ? "#e8b23a" : K.petal} stroke="#e3d6bf" strokeWidth=".5" />;
    });
  };
  return (
    <g>
      <path d="M40 60C110 8 370 4 444 54C486 84 482 190 440 222C390 252 96 254 40 222C0 196 0 90 40 60Z" fill={K.blob} />
      <circle cx="240" cy="96" r="58" fill={K.ac2} opacity=".35" />
      {/* trees */}
      <circle cx="72" cy="150" r="30" fill={K.sage} opacity=".85" />
      <circle cx="98" cy="132" r="24" fill={K.sage} />
      <circle cx="408" cy="146" r="28" fill={K.sage} opacity=".85" />
      {/* college building */}
      <rect x="134" y="100" width="212" height="110" fill={K.surf} stroke={K.ac2} strokeWidth="2.5" />
      <rect x="126" y="94" width="228" height="10" rx="3" fill={K.ac2} />
      <Arch x={150} y={210} w={40} h={78} stroke={K.ac2} sw={2.5} inner={false} />
      <Arch x={290} y={210} w={40} h={78} stroke={K.ac2} sw={2.5} inner={false} />
      <Arch x={204} y={210} w={72} h={150} sw={3} />
      {/* dome and side domes */}
      <path d="M212 62C212 40 268 40 268 62Z" fill={K.ac} />
      <path d="M240 40V30" stroke={K.ac} strokeWidth="2.5" />
      <circle cx="240" cy="28" r="3" fill={K.ac} />
      <path d="M136 94C136 80 160 80 160 94ZM320 94C320 80 344 80 344 94Z" fill={K.ac} opacity=".85" />
      {garland(140, 340, 108, 10)}
      <Kn x={240} y={102.5} ch="ಕಲಿಕಾ ಲೋಕ" size={8} fill="#2a1a12" weight={700} />
      {/* bus */}
      <g>
        <rect x="356" y="160" width="96" height="44" rx="10" fill={K.ac} />
        <rect x="364" y="168" width="18" height="16" rx="3" fill={K.paper} opacity=".9" />
        <rect x="388" y="168" width="18" height="16" rx="3" fill={K.paper} opacity=".9" />
        <rect x="412" y="168" width="18" height="16" rx="3" fill={K.paper} opacity=".9" />
        <rect x="436" y="166" width="12" height="24" rx="3" fill={K.paper} opacity=".7" />
        <circle cx="376" cy="206" r="8" fill={K.esp} />
        <circle cx="434" cy="206" r="8" fill={K.esp} />
      </g>
      <rect x="30" y="206" width="420" height="8" rx="4" fill={K.ink} opacity=".08" />
      {/* friends */}
      <g>
        <clipPath id={`${id}-ground`}>
          <path d="M40 60C110 8 370 4 444 54C486 84 482 190 440 222C390 252 96 254 40 222C0 196 0 90 40 60Z" />
        </clipPath>
        <g clipPath={`url(#${id}-ground)`}>
          <Person x={102} y={180} s={0.95} look={{ ...CAST_LOOKS.arjun, strap: K.esp }} />
          <Person x={170} y={186} s={1.05} look={{ skin: SKIN.honey, hair: "braid", top: K.ac, collar: "round", jasmine: true, earrings: true, arm: "wave", mouth: "grin" }} />
          <Person x={318} y={184} s={1} flip look={{ ...CAST_LOOKS.rohan, arm: "book" }} />
        </g>
      </g>
      <g className="ka-float">
        <Bubble x={196} y={134} w={88} h={30} tx={190} ty={168}>
          <Serif x={240} y={154} size={15}>
            Namaskara!
          </Serif>
        </Bubble>
      </g>
      <JasmineSprig x={30} y={214} s={1.2} rot={-8} />
      <Kn x={432} y={70} ch="ಅ" size={34} opacity={0.3} className="ka-float ka-d1" />
      <Kn x={44} y={56} ch="ಕ" size={28} opacity={0.3} className="ka-float ka-d2" />
      <Spark x={380} y={36} r={7} />
      <Spark x={110} y={80} r={5} fill={K.sage} delay={-1.4} />
    </g>
  );
}
