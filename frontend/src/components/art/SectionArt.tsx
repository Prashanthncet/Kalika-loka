"use client";
import { Arch, ArtSvg, BlobWindow, Bubble, Chai, Jasmine, JasmineSprig, K, Kn, Label, Serif, Shadow, Spark, useArtId } from "./core";
import { CAST_LOOKS, Person, SKIN } from "./people";
import type { SectionName } from "./names";

export type { SectionName };


/** One illustration per app section (240×200 drawing, scales to its container). Decorative. */
export function SectionArt({ name, label }: { name: SectionName; label?: string }) {
  const Scene = SCENES[name];
  return (
    <ArtSvg viewBox="0 0 240 200" label={label}>
      <Scene />
    </ArtSvg>
  );
}

/* ───────────────────────── Scenes ───────────────────────── */

function Dashboard() {
  return (
    <g>
      <BlobWindow v={0}>
        <Arch x={70} y={204} w={100} h={170} />
        <circle cx="120" cy="88" r="24" fill={K.ac2} opacity=".5" />
        <Person x={120} y={118} s={1.2} look={{ skin: SKIN.cocoa, hair: "wavy", top: K.ac, collar: "round", arm: "wave", strap: K.esp }} />
      </BlobWindow>
      <Kn x={196} y={60} ch="ಕ" size={36} opacity={0.28} className="ka-float" />
      <Chai x={190} y={182} s={1.05} />
      <JasmineSprig x={40} y={184} s={1.1} rot={-8} />
      <Spark x={52} y={48} r={6} />
      <Spark x={206} y={118} r={4} fill={K.sage} delay={-1.2} />
    </g>
  );
}

function PathScene() {
  return (
    <g>
      <BlobWindow v={1}>
        <circle cx="168" cy="64" r="20" fill={K.ac2} opacity=".55" />
        <path d="M150 48q4 -4 8 0q4 -4 8 0M176 38q3 -3 6 0q3 -3 6 0" stroke={K.ink} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity=".55" />
        <path d="M0 140C40 110 90 104 130 120C160 132 190 104 240 96V200H0Z" fill={K.sageSoft} />
        <path d="M0 140C40 110 90 104 130 120C160 132 190 104 240 96" fill="none" stroke={K.sage} strokeWidth="1.5" opacity=".5" />
        <path d="M0 182C60 158 130 162 240 158V200H0Z" fill={K.sage} opacity=".9" />
        <path d="M26 204C60 184 124 186 110 166C98 150 140 140 156 128C168 119 178 113 190 108" fill="none" stroke={K.paper} strokeWidth="7" strokeLinecap="round" />
        <path d="M26 204C60 184 124 186 110 166C98 150 140 140 156 128C168 119 178 113 190 108" fill="none" stroke={K.ac} strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 8" />
        <circle cx="110" cy="166" r="5" fill={K.ac2} stroke={K.paper} strokeWidth="2" />
        <circle cx="156" cy="128" r="5" fill={K.ac2} stroke={K.paper} strokeWidth="2" />
      </BlobWindow>
      {/* flag at the top */}
      <path d="M190 108V68" stroke={K.ink} strokeWidth="2.2" strokeLinecap="round" />
      <path className="ka-sway" d="M191 68L214 74L191 82Z" fill={K.ac} />
      <circle cx="190" cy="108" r="3" fill={K.ink} />
      {/* signpost: ಅ → A */}
      <path d="M50 186V150" stroke={K.wood} strokeWidth="3" strokeLinecap="round" />
      <g className="ka-bob">
        <rect x="24" y="128" width="54" height="24" rx="6" fill={K.paper} stroke={K.ink} strokeWidth="1.5" />
        <Kn x={38} y={146} ch="ಅ" size={14} />
        <path d="M47 140H57M54 136.5L58 140L54 143.5" stroke={K.ink} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Serif x={67} y={146} size={16}>
          A
        </Serif>
      </g>
      <Spark x={214} y={42} r={5} />
      <Spark x={34} y={86} r={4} fill={K.sage} delay={-1.5} />
    </g>
  );
}

function Talk() {
  return (
    <g>
      <BlobWindow v={2}>
        <Person x={86} y={120} s={1.25} look={{ skin: SKIN.honey, hair: "ponytail", top: K.ac, collar: "round", mouth: "talk", earrings: true }} />
      </BlobWindow>
      <g className="ka-float">
        <Bubble x={128} y={26} w={96} h={48} tx={114} ty={106}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <rect key={i} className="ka-eq" style={{ animationDelay: `${-i * 0.17}s` }} x={142 + i * 8} y={[44, 38, 34, 40, 32, 38, 42, 36, 44][i]} width="4" height={[12, 24, 32, 20, 36, 24, 14, 28, 12][i] / 1.1} rx="2" fill={i % 3 === 1 ? K.ink : K.ac} />
          ))}
        </Bubble>
      </g>
      <g className="ka-float ka-d2">
        <Bubble x={150} y={110} w={74} h={34} tx={214} ty={158} fill={K.ink} stroke={K.ink}>
          <Serif x={187} y={132} size={17} fill={K.bg}>
            nice!
          </Serif>
        </Bubble>
      </g>
      <Kn x={30} y={58} ch="ಮಾ" size={26} opacity={0.3} className="ka-float ka-d1" />
      <Spark x={222} y={20} r={5} />
      <Spark x={40} y={150} r={4} fill={K.sage} delay={-2} />
    </g>
  );
}

function Speak() {
  return (
    <g>
      <BlobWindow v={3}>
        {/* bus */}
        <rect x="18" y="48" width="190" height="70" rx="15" fill={K.ac} />
        <rect x="18" y="98" width="190" height="7" fill={K.cream} opacity=".35" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={30 + i * 34} y="60" width="26" height="26" rx="5" fill={K.paper} opacity=".92" />
        ))}
        <rect x="172" y="60" width="28" height="34" rx="6" fill={K.paper} opacity=".7" />
        <rect x="126" y="36" width="70" height="16" rx="4" fill={K.esp} />
        <Kn x={161} y={48} ch="ಮೈಸೂರು" size={10} fill="#f0b487" />
        <circle cx="58" cy="120" r="12" fill={K.esp} />
        <circle cx="58" cy="120" r="4.5" fill={K.sand} />
        <circle cx="172" cy="120" r="12" fill={K.esp} />
        <circle cx="172" cy="120" r="4.5" fill={K.sand} />
        <rect x="0" y="128" width="240" height="80" fill={K.sand} />
        <Person x={76} y={136} s={1.05} look={{ skin: SKIN.wheat, hair: "long", top: K.sage, collar: "round", earrings: true, mouth: "open" }} />
        <Person x={166} y={138} s={1.05} flip look={{ skin: SKIN.deep, hair: "short", top: K.blue, collar: "shirt", beard: true, mouth: "grin" }} />
      </BlobWindow>
      <g className="ka-float">
        <Bubble x={8} y={64} w={86} h={30} tx={66} ty={112}>
          <Serif x={51} y={84} size={14}>
            Mysuru bus?
          </Serif>
        </Bubble>
      </g>
      <g className="ka-float ka-d2">
        <Bubble x={150} y={70} w={82} h={30} tx={170} ty={114} fill={K.ink} stroke={K.ink}>
          <Serif x={191} y={90} size={14} fill={K.bg}>
            Yes, hop in!
          </Serif>
        </Bubble>
      </g>
      <Spark x={222} y={56} r={5} />
    </g>
  );
}

function Pronounce() {
  const arc = (r: number) => `M${104} ${128 - r}A${r} ${r} 0 0 1 ${104} ${128 + r}`;
  return (
    <g>
      <BlobWindow v={1}>
        <Person x={80} y={118} s={1.25} look={{ skin: SKIN.cocoa, hair: "short", top: K.sage, collar: "shirt", mouth: "o" }} />
      </BlobWindow>
      <g fill="none" stroke={K.ac} strokeWidth="3" strokeLinecap="round">
        {[10, 18, 26].map((r, i) => (
          <path key={r} className="ka-twinkle" style={{ animationDelay: `${i * 0.35}s`, transformOrigin: "0% 50%" }} d={arc(r)} opacity={1 - i * 0.25} />
        ))}
      </g>
      <g className="ka-float">
        <g transform="rotate(6 182 70)">
          <rect x="146" y="38" width="74" height="66" rx="14" fill={K.ink} />
          <Serif x={183} y={78} size={32} fill={K.bg}>
            /θ/
          </Serif>
          <Label x={183} y={95} size={9} fill={K.ac2} spacing={1.5}>
            THINK
          </Label>
        </g>
      </g>
      <path d="M138 168q6 -14 12 0t12 0t12 0t12 0t12 0" fill="none" stroke={K.ac2} strokeWidth="2.4" strokeLinecap="round" />
      <Kn x={36} y={50} ch="ತ" size={28} opacity={0.3} className="ka-float ka-d1" />
      <Spark x={226} y={130} r={5} fill={K.sage} />
    </g>
  );
}

function Write() {
  const wave = (x: number, y: number, n: number) => `M${x} ${y}` + "q3 -6 6 0t6 0".repeat(n);
  return (
    <g>
      <BlobWindow v={0} />
      <g className="ka-bob ka-slow">
        <g transform="rotate(-7 120 110)">
          <rect x="58" y="34" width="126" height="148" rx="9" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M64 ${70 + i * 15}H178`} stroke={K.line} strokeWidth="1.2" />
          ))}
          <path d="M80 40V178" stroke={K.ac2} strokeWidth="1.2" opacity=".7" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={70 + i * 21} cy="34" r="4" fill="none" stroke={K.ink} strokeWidth="1.6" />
          ))}
          <g fill="none" stroke={K.ink} strokeWidth="1.6" strokeLinecap="round">
            <path d={wave(88, 66, 6)} />
            <path d={wave(88, 81, 3)} />
            <path d={wave(88, 111, 7)} />
            <path d={wave(88, 126, 4)} />
          </g>
          {/* the mistake, and the fix */}
          <path d="M112 96q4 -6 8 0t8 0t8 0" fill="none" stroke={K.ink} strokeWidth="1.6" opacity=".45" />
          <path d="M110 92L140 100" stroke={K.ac} strokeWidth="2.4" strokeLinecap="round" />
          <path d={wave(88, 96, 2)} fill="none" stroke={K.ink} strokeWidth="1.6" />
          <Serif x={150} y={93} size={16} fill={K.sage}>
            went
          </Serif>
          <path d="M140 102q4 3 8 0" stroke={K.sage} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      </g>
      {/* pen */}
      <g transform="rotate(38 186 150)">
        <rect x="160" y="144" width="62" height="11" rx="5.5" fill={K.ink} />
        <rect x="200" y="144" width="5" height="11" fill={K.gold} />
        <path d="M160 144L144 149.5L160 155Z" fill={K.gold} />
        <path d="M150 149.5H158" stroke={K.ink} strokeWidth="1" />
      </g>
      <JasmineSprig x={44} y={190} s={1} rot={-14} />
      <Spark x={204} y={40} r={6} />
      <circle className="ka-drop" cx="40" cy="70" r="4" fill={K.ac} />
    </g>
  );
}

function Games() {
  const tile = (x: number, y: number, rot: number, fill: string, child: React.ReactNode, cls: string, stroke?: string) => (
    <g className={cls}>
      <g transform={`rotate(${rot} ${x + 24} ${y + 24})`}>
        <rect x={x} y={y + 4} width="48" height="48" rx="11" fill={K.ink} opacity=".12" />
        <rect x={x} y={y} width="48" height="48" rx="11" fill={fill} stroke={stroke} strokeWidth={stroke ? 1.6 : 0} />
        {child}
      </g>
    </g>
  );
  return (
    <g>
      <BlobWindow v={2} />
      {tile(44, 62, -12, K.ink, <Serif x={68} y={97} size={34} fill={K.bg}>A</Serif>, "ka-float")}
      {tile(100, 36, 8, K.ac, <Kn x={124} y={68} ch="ಕ" size={28} fill={K.cream} />, "ka-float ka-d1")}
      {tile(148, 94, -5, K.paper, <Label x={172} y={128} size={28} fill={K.ac} weight={800}>?</Label>, "ka-float ka-d2", K.ink)}
      {/* die */}
      <g className="ka-float ka-d3">
        <g transform="rotate(16 104 140)">
          <rect x="82" y="118" width="44" height="44" rx="10" fill={K.sageSoft} stroke={K.sage} strokeWidth="1.8" />
          {[
            [94, 130],
            [114, 130],
            [104, 140],
            [94, 150],
            [114, 150],
          ].map(([cx, cy]) => (
            <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="3.2" fill={K.sage} />
          ))}
        </g>
      </g>
      <Spark x={196} y={52} r={7} />
      <Spark x={36} y={150} r={5} fill={K.sage} delay={-1.3} />
      <Spark x={170} y={176} r={4} delay={-2.2} />
    </g>
  );
}

function Mistakes() {
  const chip = (x: number, y: number, w: number, o = 0.2) => <rect x={x} y={y} width={w} height="9" rx="4.5" fill={K.ink} opacity={o} />;
  return (
    <g>
      <BlobWindow v={3} />
      <g transform="rotate(-4 118 104)">
        <rect x="40" y="44" width="156" height="118" rx="12" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
        <circle cx="118" cy="44" r="5" fill={K.ac} />
        {chip(56, 70, 18)}
        {chip(80, 70, 30)}
        {chip(116, 70, 40)}
        {chip(162, 70, 18)}
        {chip(56, 104, 22)}
        <rect x="84" y="102" width="46" height="13" rx="6.5" fill="none" stroke={K.ac} strokeWidth="1.8" />
        {chip(89, 104, 36, 0.35)}
        <path d="M86 114L128 103" stroke={K.ac} strokeWidth="2.2" strokeLinecap="round" />
        <Serif x={107} y={96} size={17} fill={K.sage}>
          have
        </Serif>
        {chip(136, 104, 26)}
        {chip(56, 136, 40)}
        {chip(102, 136, 22)}
        {chip(130, 136, 34)}
      </g>
      <g className="ka-float">
        <circle cx="160" cy="118" r="27" fill={K.paper} opacity=".35" />
        <circle cx="160" cy="118" r="27" fill="none" stroke={K.ink} strokeWidth="5" />
        <path d="M180 138L204 162" stroke={K.ac} strokeWidth="10" strokeLinecap="round" />
        <path d="M148 104a16 16 0 0 1 14 -5" stroke={K.paper} strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <g className="ka-float ka-d2">
        <circle cx="46" cy="160" r="15" fill={K.sage} />
        <path d="M39 160L44 165L54 154" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Spark x={212} y={46} r={6} />
    </g>
  );
}

function Learn() {
  const book = (x: number, y: number, w: number, fill: string) => (
    <g>
      <rect x={x} y={y} width={w} height="18" rx="3" fill={fill} />
      <rect x={x + w - 10} y={y + 3} width="8" height="12" rx="1.5" fill={K.cream} opacity=".8" />
      <rect x={x + 10} y={y} width="5" height="18" fill="#000" opacity=".12" />
    </g>
  );
  return (
    <g>
      <BlobWindow v={0} />
      <Shadow cx={118} cy={180} rx={72} />
      {book(54, 158, 128, K.sage)}
      {book(64, 140, 112, K.plum)}
      {book(50, 122, 130, K.ac)}
      <g className="ka-float ka-slow">
        <path d="M118 116C102 106 80 106 62 112V70C80 64 102 64 118 74Z" fill={K.paper} stroke={K.ink} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M118 116C134 106 156 106 174 112V70C156 64 134 64 118 74Z" fill={K.paper} stroke={K.ink} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M118 74V116" stroke={K.ink} strokeWidth="1.2" />
        <Kn x={90} y={100} ch="ಅ" size={26} />
        <Serif x={146} y={102} size={32}>
          a
        </Serif>
      </g>
      {/* diya */}
      <g>
        <circle cx="204" cy="140" r="16" fill={K.ac2} opacity=".22" className="ka-twinkle" />
        <path className="ka-flicker" d="M204 128C199 136 200 144 204 146C208 144 209 136 204 128Z" fill="#f2b544" />
        <path d="M186 148C190 160 218 160 222 148Z" fill={K.ac} />
        <path d="M184 148H224" stroke={K.ink} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <Spark x={40} y={64} r={6} />
      <Spark x={196} y={58} r={4} fill={K.sage} delay={-1.6} />
    </g>
  );
}

function Classroom() {
  return (
    <g>
      <BlobWindow v={1}>
        <rect x="26" y="40" width="150" height="104" rx="9" fill={K.wood} />
        <rect x="32" y="46" width="138" height="88" rx="5" fill={K.board} />
        <Serif x={84} y={82} size={26} fill="#f3ead6">
          Hello!
        </Serif>
        <path d="M54 90q30 6 60 0" stroke="#f3ead6" strokeWidth="1.5" fill="none" opacity=".7" strokeLinecap="round" />
        <Kn x={86} y={114} ch="ನಮಸ್ಕಾರ" size={14} fill="#f3ead6" opacity={0.8} weight={500} />
        <path d="M132 64l8 8m0 -8l-8 8" stroke="#e29358" strokeWidth="1.6" opacity=".8" />
        <rect x="26" y="138" width="150" height="6" rx="2" fill="#4c2f1c" />
        <rect x="120" y="134" width="12" height="4" rx="1.5" fill="#f3ead6" />
        <Person x={186} y={112} s={1.05} flip look={{ ...CAST_LOOKS.kavya, arm: "point", mouth: "open" }} />
        <rect x="0" y="160" width="240" height="40" fill={K.sand} />
        <circle cx="62" cy="172" r="12" fill={K.hair} />
        <path d="M44 200C44 182 80 182 80 200Z" fill={K.sage} />
        <circle cx="112" cy="176" r="12" fill="#3a2316" />
        <circle cx="117" cy="164" r="5" fill="#3a2316" />
        <path d="M94 204C94 186 130 186 130 204Z" fill={K.ac} />
      </BlobWindow>
      <Spark x={212} y={50} r={6} />
      <Spark x={24} y={128} r={4} fill={K.sage} delay={-1} />
    </g>
  );
}

const SHELF_COLORS = [K.ac, K.sage, K.plum, K.gold, K.blue, K.ink, K.ac2, K.sage];

function Shelf({ y, x0, x1, seed }: { y: number; x0: number; x1: number; seed: number }) {
  const out: React.ReactNode[] = [];
  let x = x0;
  let i = 0;
  while (x < x1 - 6) {
    const w = 6 + ((seed * 7 + i * 5) % 5);
    const h = 18 + ((seed * 3 + i * 7) % 9);
    const lean = (seed + i) % 6 === 4;
    out.push(<rect key={i} x={x} y={y - h} width={w} height={h} rx="1.5" fill={SHELF_COLORS[(seed + i) % SHELF_COLORS.length]} transform={lean ? `rotate(14 ${x} ${y})` : undefined} opacity={(i + seed) % 4 === 3 ? 0.75 : 1} />);
    x += w + (lean ? 6 : 1.5);
    i++;
  }
  return <g>{out}</g>;
}

function Library() {
  return (
    <g>
      <BlobWindow v={2}>
        <Arch x={36} y={204} w={124} h={176} stroke={K.wood} sw={4} />
        {[88, 120, 152, 184].map((y, i) => (
          <g key={y}>
            <Shelf y={y} x0={i === 0 ? 54 : 46} x1={i === 0 ? 142 : 150} seed={i + 2} />
            <rect x="42" y={y} width="112" height="4" rx="1" fill={K.wood} />
          </g>
        ))}
        <Person x={180} y={128} s={0.9} look={{ ...CAST_LOOKS.meera, arm: "book" }} />
      </BlobWindow>
      <path d="M182 24V56" stroke={K.ink} strokeWidth="1.4" />
      <g className="ka-bob">
        <path d="M170 68L194 68L188 56H176Z" fill={K.ac} />
        <circle cx="182" cy="72" r="3.5" fill="#f2b544" />
      </g>
      <Kn x={214} y={40} ch="ಓ" size={26} opacity={0.3} className="ka-float ka-d1" />
      <Spark x={36} y={56} r={6} />
    </g>
  );
}

function Vocabulary() {
  return (
    <g>
      <BlobWindow v={3} />
      <g transform="rotate(-24 100 196)">
        <rect x="54" y="50" width="92" height="124" rx="13" fill={K.sageSoft} stroke={K.sage} strokeWidth="1.6" />
      </g>
      <g transform="rotate(-10 86 196)">
        <rect x="40" y="48" width="92" height="124" rx="13" fill={K.esp} />
        <Kn x={70} y={112} ch="ಧೈರ್ಯ" size={17} fill="#f0b487" />
        <rect x="52" y="124" width="34" height="4" rx="2" fill="#f0b487" opacity=".4" />
      </g>
      <g className="ka-float">
        <g transform="rotate(8 120 196) translate(18 0)">
          <rect x="74" y="44" width="92" height="124" rx="13" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
          <Label x={120} y={70} size={7.5} fill={K.ac} spacing={1.6}>
            ADJECTIVE
          </Label>
          <Serif x={120} y={110} size={30}>
            brave
          </Serif>
          <path d="M98 122H142" stroke={K.line} strokeWidth="1.4" />
          <Serif x={120} y={142} size={13} fill={K.ink2}>
            not afraid
          </Serif>
        </g>
      </g>
      <path d="M196 70a20 20 0 0 1 4 30" fill="none" stroke={K.ac} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M194 98L200 102L204 95" fill="none" stroke={K.ac} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <Spark x={44} y={60} r={6} />
      <Spark x={206} y={160} r={4} fill={K.sage} delay={-1.4} />
    </g>
  );
}

function Tutor() {
  return (
    <g>
      <BlobWindow v={0}>
        <Person x={62} y={118} s={1.1} look={{ ...CAST_LOOKS.arjun, headphones: true, mouth: "talk" }} />
      </BlobWindow>
      <g>
        <rect x="96" y="50" width="120" height="84" rx="9" fill={K.esp} />
        <rect x="102" y="56" width="108" height="72" rx="5" fill="#3a2519" />
        <circle cx="114" cy="68" r="7" fill="#b45f2b" />
        <Serif x={114} y={72.5} size={11} fill="#fbf6ec">
          K
        </Serif>
        <rect x="126" y="62" width="64" height="16" rx="8" fill="#f4eee4" />
        <rect x="132" y="68" width="40" height="4" rx="2" fill="#5c5249" opacity=".6" />
        <rect x="148" y="84" width="56" height="16" rx="8" fill="#e29358" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} className="ka-eq" style={{ animationDelay: `${-i * 0.2}s` }} x={156 + i * 7} y="88" width="3" height="8" rx="1.5" fill="#2a140a" />
        ))}
        <rect x="112" y="106" width="52" height="14" rx="7" fill="#f4eee4" opacity=".85" />
        <path d="M86 134H226L234 146H78Z" fill={K.sand} stroke={K.ink} strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="142" y="138" width="28" height="4" rx="2" fill={K.ink} opacity=".25" />
      </g>
      <Chai x={210} y={182} s={0.95} />
      <Spark x={222} y={36} r={6} />
      <Spark x={30} y={50} r={4} fill={K.sage} delay={-1.1} />
    </g>
  );
}

function Translate() {
  const arrow = (d: string, hx: number, hy: number, rot: number) => (
    <g stroke={K.ac} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
      <path d={`M${hx - 6} ${hy - 4}L${hx} ${hy}L${hx - 6} ${hy + 4}`} transform={`rotate(${rot} ${hx} ${hy})`} />
    </g>
  );
  return (
    <g>
      <BlobWindow v={2} />
      <g className="ka-float">
        <g transform="rotate(-7 78 106)">
          <rect x="38" y="58" width="80" height="96" rx="15" fill={K.esp} stroke={K.line} strokeWidth="1" />
          <Kn x={78} y={118} ch="ಕ" size={50} fill="#f0b487" />
        </g>
      </g>
      <g className="ka-float ka-d2">
        <g transform="rotate(6 162 110)">
          <rect x="122" y="62" width="80" height="96" rx="15" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
          <Serif x={162} y={124} size={48}>
            Aa
          </Serif>
        </g>
      </g>
      {arrow("M88 46C106 26 140 26 156 46", 156, 46, 52)}
      {arrow("M154 170C136 190 102 190 86 170", 86, 170, 232)}
      <Jasmine x={214} y={168} s={1.2} />
      <Jasmine x={200} y={182} s={0.8} rot={30} />
      <Spark x={30} y={170} r={6} />
      <Spark x={212} y={42} r={4} fill={K.sage} delay={-1.6} />
    </g>
  );
}

function Progress() {
  const bars = [
    { x: 56, h: 34, fill: K.sageSoft },
    { x: 88, h: 56, fill: K.sage, o: 0.55 },
    { x: 120, h: 80, fill: K.sage },
    { x: 152, h: 108, fill: K.ac },
  ];
  return (
    <g>
      <BlobWindow v={3} />
      {bars.map((b, i) => (
        <g key={b.x} className="ka-float" style={{ animationDelay: `${-i * 0.6}s`, animationDuration: "7s" }}>
          <rect x={b.x} y={168 - b.h} width="24" height={b.h + 6} rx="6" fill={b.fill} opacity={b.o} stroke={i === 0 ? K.sage : undefined} strokeWidth="1.4" />
        </g>
      ))}
      <rect x="40" y="168" width="160" height="12" fill={K.bg} opacity="0" />
      <path d="M42 170H200" stroke={K.ink} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M68 122L100 102L132 76L164 46" stroke={K.ink} strokeWidth="1.6" strokeDasharray="4 4" fill="none" strokeLinecap="round" />
      {[
        [68, 122],
        [100, 102],
        [132, 76],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="4" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
      ))}
      <path d="M170 60V26" stroke={K.ink} strokeWidth="2" strokeLinecap="round" />
      <path className="ka-sway" d="M171 26L192 31L171 38Z" fill={K.ac2} />
      {/* sprout */}
      <path d="M68 136V126" stroke={K.sage} strokeWidth="1.6" />
      <path d="M68 128C62 128 58 124 58 118C64 118 68 122 68 128ZM68 126C74 126 78 122 78 116C72 116 68 120 68 126Z" fill={K.sage} />
      <Spark x={212} y={72} r={6} />
      <Spark x={34} y={84} r={4} fill={K.sage} delay={-1.2} />
    </g>
  );
}

function Profile() {
  const id = useArtId();
  return (
    <g>
      <BlobWindow v={1} />
      <path d="M100 10L114 60M140 10L126 60" stroke={K.ac} strokeWidth="5" strokeLinecap="round" />
      <g className="ka-bob ka-slow">
        <g transform="rotate(4 120 120)">
          <rect x="70" y="54" width="100" height="134" rx="13" fill={K.paper} stroke={K.ink} strokeWidth="1.6" />
          <path d="M70 80V67A13 13 0 0 1 83 54H157A13 13 0 0 1 170 67V80Z" fill={K.ac} />
          <rect x="108" y="60" width="24" height="6" rx="3" fill={K.paper} />
          <Label x={120} y={76} size={7} fill={K.cream} spacing={2}>
            STUDENT
          </Label>
          <clipPath id={`${id}-pf`}>
            <circle cx="120" cy="112" r="22" />
          </clipPath>
          <circle cx="120" cy="112" r="22" fill={K.blob} />
          <g clipPath={`url(#${id}-pf)`}>
            <Person x={120} y={110} s={0.85} look={{ skin: SKIN.caramel, hair: "bun", top: K.sage, collar: "round", jasmine: true, earrings: true }} />
          </g>
          <circle cx="120" cy="112" r="22" fill="none" stroke={K.ink} strokeWidth="1.4" />
          <rect x="92" y="144" width="56" height="7" rx="3.5" fill={K.ink} opacity=".8" />
          <rect x="102" y="157" width="36" height="5" rx="2.5" fill={K.ink2} opacity=".45" />
          <g stroke={K.ink} strokeWidth="1.3" opacity=".55">
            {[0, 3, 5, 9, 11, 14, 17, 19, 23, 26, 28, 32, 35].map((dx) => (
              <path key={dx} d={`M${101 + dx} 168V180`} strokeWidth={dx % 3 === 0 ? 2 : 1} />
            ))}
          </g>
        </g>
      </g>
      <JasmineSprig x={190} y={188} s={1.05} rot={10} />
      <Kn x={44} y={78} ch="ನಾ" size={26} opacity={0.3} className="ka-float ka-d1" />
      <Spark x={46} y={150} r={6} />
    </g>
  );
}

const SCENES: Record<SectionName, () => React.ReactNode> = {
  dashboard: Dashboard,
  path: PathScene,
  talk: Talk,
  speak: Speak,
  pronounce: Pronounce,
  write: Write,
  games: Games,
  mistakes: Mistakes,
  learn: Learn,
  classroom: Classroom,
  library: Library,
  vocabulary: Vocabulary,
  tutor: Tutor,
  translate: Translate,
  progress: Progress,
  profile: Profile,
};
