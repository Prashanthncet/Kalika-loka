"use client";
import { ArtSvg, Bubble, Chai, K, Kn, Label, Serif, Spark } from "./core";
import type { ArtTone, GameId } from "./names";

export type { GameId };

/**
 * Small picture for a game tile (240×140 drawing). `tone` matches the tile it sits on:
 * "espresso" (dark tile), "accent" (primaryContainer tile) or "paper"; all three follow light/dark mode.
 */
export function GameArt({ id, tone = "paper", label }: { id: GameId; tone?: ArtTone; label?: string }) {
  const Draw = DRAW[id];
  return (
    <ArtSvg viewBox="0 0 240 140" tone={tone} label={label}>
      <Draw />
    </ArtSvg>
  );
}

const chip = (x: number, y: number, w: number, o = 0.22) => <rect x={x} y={y} width={w} height="10" rx="5" fill={K.ink} opacity={o} />;

function Detective() {
  return (
    <g>
      <ellipse cx="120" cy="74" rx="108" ry="58" fill={K.blob} />
      {chip(26, 46, 26)}
      {chip(58, 46, 44)}
      {chip(108, 46, 30)}
      {chip(26, 92, 34)}
      {chip(66, 92, 22)}
      {chip(170, 92, 40)}
      <rect x="112" y="64" width="64" height="22" rx="11" fill={K.paper} stroke={K.ac} strokeWidth="1.8" />
      <Serif x={144} y={80} size={15} fill={K.ink} opacity={0.55}>
        having
      </Serif>
      <path d="M118 79L170 71" stroke={K.ac} strokeWidth="2.2" strokeLinecap="round" />
      {chip(26, 70, 40)}
      {chip(72, 70, 30)}
      <g className="ka-float">
        <circle cx="146" cy="75" r="30" fill={K.ac2} opacity=".12" />
        <circle cx="146" cy="75" r="30" fill="none" stroke={K.ink} strokeWidth="5" />
        <path d="M168 97L192 121" stroke={K.ac} strokeWidth="10" strokeLinecap="round" />
        <path d="M130 58a20 20 0 0 1 14 -6" stroke={K.ink} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".5" />
      </g>
      <Label x={206} y={44} size={22} fill={K.ac} weight={800}>
        ?
      </Label>
      <Label x={218} y={66} size={14} fill={K.ink2} weight={800}>
        ?
      </Label>
      <Spark x={26} y={24} r={5} />
    </g>
  );
}

function Order() {
  const words: [string, number, number, number][] = [
    ["I", 30, 64, -6],
    ["go", 66, 44, 5],
    ["to", 112, 70, -4],
    ["college", 150, 48, 7],
  ];
  const widths = [28, 36, 32, 68];
  return (
    <g>
      <ellipse cx="120" cy="76" rx="108" ry="56" fill={K.blob} />
      {words.map(([w, x, y, r], i) => (
        <g key={w} className="ka-float" style={{ animationDelay: `${-i * 1.3}s` }}>
          <g transform={`rotate(${r} ${x + widths[i] / 2} ${y + 15})`}>
            <rect x={x} y={y + 3} width={widths[i]} height="30" rx="9" fill={K.ink} opacity=".14" />
            <rect x={x} y={y} width={widths[i]} height="30" rx="9" fill={i === 3 ? K.ac : K.paper} stroke={i === 3 ? K.ac : K.ink} strokeWidth="1.6" />
            <Label x={x + widths[i] / 2} y={y + 20} size={14} fill={i === 3 ? "#fffaf3" : K.ink} weight={700}>
              {w}
            </Label>
          </g>
        </g>
      ))}
      <path d="M182 92C176 118 120 126 92 112" fill="none" stroke={K.ink} strokeWidth="1.8" strokeDasharray="4 4" strokeLinecap="round" />
      <path d="M99 107L91 112L99 117" fill="none" stroke={K.ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 118H210" stroke={K.line} strokeWidth="2" strokeLinecap="round" />
      <Spark x={214} y={30} r={5} />
    </g>
  );
}

function Pairs() {
  const card = (x: number, rot: number, fill: string, child: React.ReactNode, stroke?: string) => (
    <g transform={`rotate(${rot} ${x + 30} 70)`}>
      <rect x={x} y="32" width="60" height="78" rx="11" fill={K.ink} opacity=".12" transform="translate(0 4)" />
      <rect x={x} y="32" width="60" height="78" rx="11" fill={fill} stroke={stroke} strokeWidth={stroke ? 1.6 : 0} />
      {child}
    </g>
  );
  return (
    <g>
      <ellipse cx="120" cy="74" rx="108" ry="56" fill={K.blob} />
      <g className="ka-float">{card(22, -8, K.paper, <Serif x={52} y={78} size={20}>brave</Serif>, K.ink)}</g>
      <g className="ka-float ka-d2">{card(158, 8, K.sageSoft, <><Serif x={188} y={68} size={15} fill={K.sage}>not</Serif><Serif x={188} y={86} size={15} fill={K.sage}>afraid</Serif></>, K.sage)}</g>
      {card(90, 0, K.ac, (
        <g>
          <rect x="98" y="40" width="44" height="62" rx="7" fill="none" stroke="#fffaf3" strokeOpacity=".5" strokeDasharray="3 3" />
          <Kn x={120} y={80} ch="ಕ" size={26} fill="#fffaf3" />
        </g>
      ))}
      <path d="M84 52C96 34 144 34 156 52" fill="none" stroke={K.ink} strokeWidth="1.8" strokeDasharray="3 4" strokeLinecap="round" />
      <path d="M120 22c-3 -5 -10 -3 -9 2c1 4 9 9 9 9s8 -5 9 -9c1 -5 -6 -7 -9 -2Z" fill={K.ac} className="ka-twinkle" />
      <Spark x={214} y={124} r={5} fill={K.sage} />
    </g>
  );
}

function Gap() {
  return (
    <g>
      <ellipse cx="120" cy="78" rx="108" ry="54" fill={K.blob} />
      <Label x={28} y={106} size={17} fill={K.ink} anchor="start" weight={700}>
        I
      </Label>
      <rect x="42" y="88" width="64" height="26" rx="8" fill="none" stroke={K.ac} strokeWidth="2" strokeDasharray="5 4" />
      <Label x={114} y={106} size={17} fill={K.ink} anchor="start" weight={700}>
        to Hubballi.
      </Label>
      <g className="ka-drop">
        <rect x="42" y="27" width="64" height="30" rx="9" fill={K.ink} opacity=".14" />
        <rect x="42" y="24" width="64" height="30" rx="9" fill={K.ac} />
        <Serif x={74} y={45} size={19} fill="#fffaf3">
          went
        </Serif>
        <path d="M74 60V76M68 70L74 76L80 70" stroke={K.ac} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g opacity=".7">
        <rect x="128" y="30" width="44" height="24" rx="8" fill={K.paper} stroke={K.ink} strokeWidth="1.4" />
        <Label x={150} y={46} size={12} fill={K.ink2} weight={600}>
          go
        </Label>
        <rect x="178" y="30" width="44" height="24" rx="8" fill={K.paper} stroke={K.ink} strokeWidth="1.4" />
        <Label x={200} y={46} size={12} fill={K.ink2} weight={600}>
          going
        </Label>
      </g>
      <Spark x={222} y={118} r={5} />
    </g>
  );
}

function Spell() {
  return (
    <g>
      <ellipse cx="120" cy="76" rx="108" ry="56" fill={K.blob} />
      {["B", "E", "E"].map((l, i) => (
        <g key={i} className="ka-float" style={{ animationDelay: `${-i * 0.9}s` }}>
          <rect x={24 + i * 38} y="74" width="32" height="36" rx="8" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
          <Label x={40 + i * 38} y={99} size={18} fill={K.ink} weight={800}>
            {l}
          </Label>
        </g>
      ))}
      {/* sound waves to the letters */}
      <g fill="none" stroke={K.ac} strokeWidth="2.2" strokeLinecap="round">
        <path className="ka-twinkle" d="M150 62q-6 8 0 16" />
        <path className="ka-twinkle" style={{ animationDelay: ".4s" }} d="M142 56q-10 14 0 28" opacity=".6" />
      </g>
      {/* the bee */}
      <g className="ka-bob">
        <path d="M120 40C130 30 142 26 152 32" fill="none" stroke={K.ink} strokeWidth="1.4" strokeDasharray="2 4" strokeLinecap="round" />
        <g className="ka-flap">
          <ellipse cx="176" cy="44" rx="10" ry="15" transform="rotate(-20 176 44)" fill={K.paper} stroke={K.ink} strokeWidth="1.4" opacity=".9" />
          <ellipse cx="190" cy="44" rx="9" ry="13" transform="rotate(20 190 44)" fill={K.paper} stroke={K.ink} strokeWidth="1.4" opacity=".9" />
        </g>
        <ellipse cx="182" cy="66" rx="24" ry="17" fill="#e8b23a" stroke={K.ink} strokeWidth="1.6" />
        <path d="M174 50.5C170 60 170 74 174 81.5M186 49.5C182 60 182 74 186 82.5" stroke="#2a1a12" strokeWidth="5" fill="none" />
        <path d="M205 66l7 0" stroke={K.ink} strokeWidth="2" strokeLinecap="round" />
        <circle cx="163" cy="64" r="9" fill="#2a1a12" />
        <circle cx="160" cy="62" r="1.8" fill="#fff" />
        <path d="M158 55C155 48 150 46 148 47M162 55C162 48 160 44 157 43" stroke={K.ink} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
      <Spark x={220} y={118} r={5} fill={K.sage} />
      <Spark x={30} y={34} r={5} />
    </g>
  );
}

function Sprint() {
  return (
    <g>
      <ellipse cx="120" cy="74" rx="108" ry="56" fill={K.blob} />
      {/* speed lines */}
      <g stroke={K.ink} strokeWidth="2.4" strokeLinecap="round" opacity=".3">
        <path d="M14 52H38M8 70H34M18 88H40" />
      </g>
      {/* stopwatch */}
      <g>
        <rect x="70" y="18" width="16" height="8" rx="3" fill={K.ink} />
        <path d="M100 30l7 -6" stroke={K.ink} strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="78" cy="70" r="38" fill={K.paper} stroke={K.ink} strokeWidth="4" />
        <path d="M78 32A38 38 0 0 1 116 70H78Z" fill={K.ac} opacity=".2" />
        {[0, 90, 180, 270].map((a) => (
          <path key={a} d="M78 38V43" stroke={K.ink} strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${a} 78 70)`} />
        ))}
        <g className="ka-spin" style={{ transformOrigin: "78px 70px" }}>
          <path d="M78 70V44" stroke={K.ac} strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="78" cy="70" r="4" fill={K.ink} />
      </g>
      {/* = and ≠ cards */}
      <g className="ka-float">
        <rect x="128" y="26" width="96" height="36" rx="10" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
        <Label x={176} y={49} size={13} fill={K.ink} weight={700}>
          big = large
        </Label>
      </g>
      <g className="ka-float ka-d2">
        <rect x="128" y="76" width="96" height="36" rx="10" fill={K.ac} />
        <Label x={176} y={99} size={13} fill="#fffaf3" weight={700}>
          hot ≠ cold
        </Label>
      </g>
      <Spark x={122} y={124} r={5} fill={K.sage} />
    </g>
  );
}

function Polite() {
  return (
    <g>
      <ellipse cx="120" cy="76" rx="108" ry="56" fill={K.blob} />
      <g opacity=".55">
        <Bubble x={20} y={18} w={96} h={30} tx={40} ty={58} fill={K.paper} stroke={K.ink2}>
          <Label x={68} y={38} size={12} fill={K.ink2} weight={600}>
            Give water.
          </Label>
          <path d="M30 34L106 32" stroke={K.ac} strokeWidth="2" strokeLinecap="round" />
        </Bubble>
      </g>
      <g className="ka-float">
        <Bubble x={52} y={62} w={176} h={40} tx={180} ty={118} fill={K.ink} stroke={K.ink}>
          <Serif x={140} y={88} size={16} fill={K.bg}>
            May I have water, please?
          </Serif>
        </Bubble>
      </g>
      <g className="ka-float ka-d2">
        <circle cx="200" cy="40" r="13" fill={K.sage} />
        <path d="M193 40L198 45L207 35" stroke="#fff" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Chai x={34} y={126} s={0.95} />
      <Spark x={222} y={110} r={5} />
    </g>
  );
}

const DRAW: Record<GameId, () => React.ReactNode> = { detective: Detective, order: Order, pairs: Pairs, gap: Gap, spell: Spell, sprint: Sprint, polite: Polite };
