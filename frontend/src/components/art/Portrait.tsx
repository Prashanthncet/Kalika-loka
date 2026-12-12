"use client";
import { ArtSvg, K, useArtId } from "./core";
import { CAST_LOOKS, Person, type PersonLook } from "./people";

import type { PortraitName } from "./names";

export type { PortraitName };

const BG: Record<PortraitName, string> = {
  kavya: "var(--mui-palette-primary-main, #b45f2b)",
  arjun: "var(--mui-palette-sage-main, #4f7a5a)",
  meera: "#8a5a7a",
  rohan: "#5a6f8f",
};

/**
 * Round head-and-shoulders portrait of a classroom character (Ms. Kavya, Arjun, Meera, Rohan).
 * `speaking` animates the mouth. Decorative by default; pass `label` to announce it.
 */
export function Portrait({ name, speaking, label, bg }: { name: PortraitName; speaking?: boolean; label?: string; bg?: string }) {
  return (
    <ArtSvg viewBox="0 0 100 100" label={label}>
      <PortraitBody name={name} speaking={speaking} bg={bg ?? BG[name]} />
    </ArtSvg>
  );
}

function PortraitBody({ name, speaking, bg }: { name: PortraitName; speaking?: boolean; bg: string }) {
  const id = useArtId();
  const look: PersonLook = { ...CAST_LOOKS[name], mouth: speaking ? "talk" : "smile" };
  return (
    <g>
      <clipPath id={`${id}-c`}>
        <circle cx="50" cy="50" r="50" />
      </clipPath>
      <g clipPath={`url(#${id}-c)`}>
        <rect width="100" height="100" fill={bg} />
        <circle cx="74" cy="22" r="30" fill="#fff" opacity=".1" />
        <rect width="100" height="100" fill={`url(#${id}-dots)`} />
        <Person x={50} y={44} s={1.85} look={look} />
      </g>
      <circle cx="50" cy="50" r="49.2" fill="none" stroke={K.cream} strokeOpacity=".18" strokeWidth="1.6" />
    </g>
  );
}
