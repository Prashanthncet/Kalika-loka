"use client";
import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";

/** Live microphone level bars, drawn from an AnalyserNode. Decorative (aria-hidden); skipped for reduced-motion users. */
export default function Waveform({ stream, onLevel }: { stream: MediaStream | null; onLevel?: (peak: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onLevel);
  useEffect(() => {
    cb.current = onLevel;
  });

  useEffect(() => {
    const el = canvas.current;
    if (!stream || !el) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const g = el.getContext("2d")!;
    const color = getComputedStyle(el).color;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(data);
      cb.current?.(Math.max(...data));
      if (reduce) return;
      const w = el.width;
      const h = el.height;
      g.clearRect(0, 0, w, h);
      g.fillStyle = color;
      const bars = 24;
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const v = data[Math.floor((i / bars) * data.length * 0.7)] / 255;
        const bh = Math.max(3, v * h);
        g.fillRect(i * bw + 1, (h - bh) / 2, bw - 3, bh);
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      void ctx.close();
    };
  }, [stream]);

  return (
    <Box aria-hidden sx={{ color: "primary.main", display: { xs: "block" }, "@media (prefers-reduced-motion: reduce)": { display: "none" } }}>
      <canvas ref={canvas} width={240} height={36} style={{ width: "100%", maxWidth: 240, height: 36, display: "block" }} />
    </Box>
  );
}
