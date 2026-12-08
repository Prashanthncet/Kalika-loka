"use client";
import { useState } from "react";
import Box from "@mui/material/Box";

/**
 * Tiny single-series sparkline (counts per day, oldest first). 2px line in the primary colour, soft area,
 * a marker on today, and a hover/focus readout for each day. No legend: the caption beside it names the series.
 */
export default function Sparkline({ data, width = 120, height = 32, label }: { data: number[]; width?: number; height?: number; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data);
  const n = data.length;
  const step = n > 1 ? width / (n - 1) : width;
  const pad = 3;
  const y = (v: number) => pad + (height - pad * 2) * (1 - v / max);
  const pts = data.map((v, i) => [i * step, y(v)] as const);
  const line = pts.map(([x, yy], i) => `${i ? "L" : "M"}${x.toFixed(1)},${yy.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const total = data.reduce((a, b) => a + b, 0);
  const dayLabel = (i: number) => {
    const ago = n - 1 - i;
    return ago === 0 ? "today" : ago === 1 ? "yesterday" : `${ago} days ago`;
  };
  return (
    <Box sx={{ position: "relative", width, height, color: "primary.main", flexShrink: 0 }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}: ${total} in the last ${n} days`} style={{ overflow: "visible", display: "block" }}>
        <path d={area} fill="currentColor" opacity={0.1} />
        <path d={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={pts[hover][0]} x2={pts[hover][0]} y1={0} y2={height} stroke="currentColor" strokeOpacity={0.3} strokeWidth={1} />}
        <circle cx={pts[hover ?? n - 1][0]} cy={pts[hover ?? n - 1][1]} r={4} fill="currentColor" stroke="var(--mui-palette-background-paper)" strokeWidth={2} />
        {data.map((v, i) => (
          <rect key={i} x={i * step - step / 2} y={0} width={step} height={height} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <title>{`${v} on ${dayLabel(i)}`}</title>
          </rect>
        ))}
      </svg>
      {hover !== null && (
        <Box sx={{ position: "absolute", bottom: height + 6, left: Math.min(Math.max(0, pts[hover][0] - 50), width - 100), width: 100, textAlign: "center", fontSize: 11.5, fontWeight: 650, color: "text.primary", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: "8px", py: 0.25, pointerEvents: "none", zIndex: 2 }}>
          {data[hover]} · {dayLabel(hover)}
        </Box>
      )}
    </Box>
  );
}
