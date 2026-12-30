"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { Theme } from "@mui/material/styles";
import CloseRounded from "@mui/icons-material/CloseRounded";
import TextDecreaseRounded from "@mui/icons-material/TextDecreaseRounded";
import TextIncreaseRounded from "@mui/icons-material/TextIncreaseRounded";
import { AnimatePresence, motion } from "motion/react";
import ListenButton from "@/components/ListenButton";
import { ErrorRetry, Thinking } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { useStream } from "@/lib/stream";
import { type Focus, paragraphs, READING_FONT } from "./types";

type Sel = { text: string; offset: number; top: number; left: number };
type Action = "explain" | "simplify" | "kannada" | "quiz";
const ACTIONS: { a: Action; label: string; kn?: boolean }[] = [
  { a: "explain", label: "Explain simply" },
  { a: "simplify", label: "Simplify" },
  { a: "kannada", label: "Kannada meaning", kn: true },
  { a: "quiz", label: "Quiz me" },
];

const SIZE_KEY = "kl.reader.size";
const SIZES = [16, 17, 18, 19, 20, 22, 24];

/** Immersive reader: paper page, serif body, adjustable size, and a helper for any selected passage. */
export default function Reader({ docId, text, focus, kannada, active = true, onSaved }: { docId: string; text: string; focus: Focus | null; kannada: boolean; active?: boolean; onSaved?: () => void }) {
  const paras = useMemo(() => paragraphs(text), [text]);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(19);
  const [sel, setSel] = useState<Sel | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<ApiError | null>(null);
  const s = useStream<{ text: string }>();
  const mobile = useMediaQuery((t: Theme) => t.breakpoints.down("md"));

  useEffect(() => {
    const v = Number(localStorage.getItem(SIZE_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read a saved preference once on mount
    if (SIZES.includes(v)) setSize(v);
  }, []);
  const changeSize = (d: number) => {
    const i = Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(size) + d));
    setSize(SIZES[i]);
    localStorage.setItem(SIZE_KEY, String(SIZES[i]));
  };

  // Scroll to a cited passage / saved note.
  useEffect(() => {
    if (!focus || !active) return;
    const el = box.current?.querySelector<HTMLElement>(`[data-hit="1"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, active]);

  const capture = useCallback(() => {
    const ws = window.getSelection();
    if (!ws || ws.isCollapsed || !ws.rangeCount || !box.current) return;
    const range = ws.getRangeAt(0);
    if (!box.current.contains(range.commonAncestorContainer)) return;
    const raw = ws.toString().replace(/\s+/g, " ").trim();
    if (raw.length < 3) return;
    const para = (range.startContainer.nodeType === 1 ? (range.startContainer as Element) : range.startContainer.parentElement)?.closest<HTMLElement>("[data-start]");
    let offset = 0;
    if (para) {
      const pre = document.createRange();
      pre.selectNodeContents(para);
      pre.setEnd(range.startContainer, range.startOffset);
      offset = Number(para.dataset.start) + pre.toString().length;
    }
    const r = range.getBoundingClientRect();
    const c = box.current.getBoundingClientRect();
    setSel({ text: raw.slice(0, 1500), offset, top: r.top - c.top, left: Math.min(Math.max(r.left - c.left + r.width / 2, 170), c.width - 170) });
    setAction(null);
    setSaved(null);
    setSaveErr(null);
    s.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- s.reset is stable
  }, []);

  // Desktop: mouseup; phones: selection handles fire selectionchange (debounced).
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onChange = () => {
      clearTimeout(t);
      t = setTimeout(capture, 450);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      clearTimeout(t);
      document.removeEventListener("selectionchange", onChange);
    };
  }, [capture]);

  function close() {
    s.reset();
    setSel(null);
    setAction(null);
    window.getSelection()?.removeAllRanges();
  }

  function run(a: Action) {
    if (!sel) return;
    setAction(a);
    setSaved(null);
    void s.start("/library/helper", { action: a, passage: sel.text });
  }

  async function save() {
    if (!sel) return;
    setSaveErr(null);
    try {
      await api("/library/notes", { method: "POST", json: { docId, quote: sel.text, offset: sel.offset, text: action && s.data ? s.data.text : "" } });
      setSaved(action && s.data ? "Saved the passage and the explanation to your notebook." : "Saved to your notebook.");
      onSaved?.();
    } catch (e) {
      setSaveErr(e as ApiError);
    }
  }

  const firstHit = focus ? paras.findIndex((p) => focus.start < p.end && focus.end > p.start) : -1;
  const answer = s.data?.text ?? s.text;
  const helper = sel && active && (
    <Box
      key="helper"
      sx={
        mobile
          ? { position: "fixed", zIndex: (t) => t.zIndex.appBar + 2, left: 10, right: 10, bottom: "calc(84px + env(safe-area-inset-bottom))" }
          : { position: "absolute", zIndex: 5, top: Math.max(sel.top - 12, 0), left: sel.left, transform: "translate(-50%, -100%)", width: 380 }
      }
    >
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: mobile ? 30 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: mobile ? 30 : 8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) e.preventDefault(); // keep the text selected on desktop
      }}
      role="dialog"
      aria-label="Reading helper"
      sx={{
        maxHeight: mobile ? "60dvh" : "50vh",
        borderRadius: mobile ? "22px" : "18px",
        bgcolor: "primaryContainer.main",
        color: "primaryContainer.contrastText",
        ".dark &": { bgcolor: "espresso", color: "#f4eee4" },
        boxShadow: "0 24px 60px -20px rgba(30,15,5,.6)",
        p: 1.5,
        overflowY: "auto",
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", mb: 1, gap: 1 }}>
        <Typography sx={{ fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", color: "primary.main", flex: 1, fontWeight: 700 }}>Reading helper</Typography>
        <ListenButton text={sel.text} compact label="Listen to the passage" />
        <IconButton onClick={close} aria-label="Close helper" sx={{ color: "text.secondary" }}>
          <CloseRounded />
        </IconButton>
      </Stack>
      {mobile && (
        <Typography className="serif" sx={{ fontSize: 16, color: "text.secondary", mb: 1, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          “{sel.text}”
        </Typography>
      )}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
        {ACTIONS.filter((x) => !x.kn || kannada).map((x) => (
          <Button
            key={x.a}
            size="small"
            onClick={() => run(x.a)}
            disabled={s.streaming}
            sx={{
              minHeight: 38,
              px: 1.5,
              color: action === x.a ? "#2a140a" : "inherit",
              bgcolor: action === x.a ? "#e29358" : "var(--mui-palette-action-hover)",
              "&:hover": { bgcolor: action === x.a ? "#e29358" : "var(--mui-palette-action-selected)" },
              "&.Mui-disabled": { color: "text.disabled" },
            }}
          >
            {x.label}
          </Button>
        ))}
        <Button size="small" onClick={save} disabled={s.streaming} sx={{ minHeight: 38, px: 1.5, color: "inherit", border: "1px solid", borderColor: "divider", "&.Mui-disabled": { color: "text.disabled" } }}>
          Save to notebook
        </Button>
      </Box>
      {action && (
        <Box sx={{ mt: 1.5, pt: 1.5, borderTop: "1px solid", borderColor: "divider" }} aria-live="polite">
          {s.streaming && !answer && (
            <Box sx={{ "& .MuiTypography-root": { color: "text.secondary" } }}>
              <Thinking label="Reading the passage" note="The local model takes a few seconds" />
            </Box>
          )}
          {answer && (
            <Typography sx={{ whiteSpace: "pre-wrap", fontSize: 15, lineHeight: 1.6 }} className={action === "kannada" ? "kn" : undefined} lang={action === "kannada" ? "kn" : "en"}>
              {answer}
            </Typography>
          )}
          {s.error && <ErrorRetry error={s.error} onRetry={() => run(action)} />}
        </Box>
      )}
      {saved && (
        <Typography variant="body2" sx={{ mt: 1, color: "#8fb998" }} role="status">
          {saved}
        </Typography>
      )}
      {saveErr && <ErrorRetry error={saveErr} />}
    </Box>
    </Box>
  );

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.5, gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ minWidth: 0 }}>
          Select any words to get help.
        </Typography>
        <Stack direction="row" sx={{ alignItems: "center" }} aria-label="Text size">
          <IconButton onClick={() => changeSize(-1)} disabled={size === SIZES[0]} aria-label="Smaller text">
            <TextDecreaseRounded />
          </IconButton>
          <Typography variant="caption" color="text.secondary" sx={{ width: 30, textAlign: "center" }}>
            {size}
          </Typography>
          <IconButton onClick={() => changeSize(1)} disabled={size === SIZES.at(-1)} aria-label="Larger text">
            <TextIncreaseRounded />
          </IconButton>
        </Stack>
      </Stack>
      <Box
        ref={box}
        onMouseUp={() => setTimeout(capture, 10)}
        onMouseDown={(e) => {
          if (!action && !(e.target as HTMLElement).closest("[role=dialog]")) setSel(null);
        }}
        sx={{
          position: "relative",
          bgcolor: "paperRaised",
          border: 1,
          borderColor: "divider",
          borderRadius: { xs: "18px", md: "22px" },
          boxShadow: "0 1px 0 rgba(60,35,15,.04), 0 30px 60px -48px rgba(60,35,15,.45)",
          px: { xs: 2.5, sm: 5, md: 8 },
          py: { xs: 3.5, md: 7 },
        }}
      >
        <Box
          component="article"
          lang="en"
          sx={{
            maxWidth: "66ch",
            mx: "auto",
            fontFamily: READING_FONT,
            fontSize: size,
            lineHeight: 1.75,
            color: "text.primary",
            overflowWrap: "break-word",
            "& p": { m: 0, mb: "1.1em", textWrap: "pretty", hyphens: "auto" },
            "& p:first-of-type::first-letter": { fontSize: "3.2em", float: "left", lineHeight: 0.9, pr: "0.08em", pt: "0.06em", color: "primary.main", fontFamily: READING_FONT },
            "& mark": { bgcolor: "primaryContainer.main", color: "inherit", borderRadius: "3px", px: "1px" },
            "& ::selection": { bgcolor: "primaryContainer.main" },
          }}
        >
          {paras.map((p, i) => {
            const hit = focus && focus.start < p.end && focus.end > p.start;
            const body = text.slice(p.start, p.end);
            if (!hit) return <p key={p.start} data-start={p.start}>{body}</p>;
            const a = Math.max(0, focus.start - p.start);
            const b = Math.min(body.length, focus.end - p.start);
            return (
              <Box component="p" key={`${p.start}-${focus.key}`} data-start={p.start} data-hit={i === firstHit ? "1" : undefined} sx={{ animation: "klFlash 1.6s ease-out", "@keyframes klFlash": { from: { backgroundColor: "var(--mui-palette-primaryContainer-main)" }, to: { backgroundColor: "transparent" } } }}>
                {body.slice(0, a)}
                <mark>{body.slice(a, b)}</mark>
                {body.slice(b)}
              </Box>
            );
          })}
        </Box>
        {!mobile && <AnimatePresence>{helper}</AnimatePresence>}
      </Box>
      {mobile && <AnimatePresence>{helper}</AnimatePresence>}
    </Box>
  );
}
