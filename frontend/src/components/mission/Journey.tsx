"use client";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import ChatOutlined from "@mui/icons-material/ChatOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import ExtensionOutlined from "@mui/icons-material/ExtensionOutlined";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import GraphicEqOutlined from "@mui/icons-material/GraphicEqOutlined";
import Groups2Outlined from "@mui/icons-material/Groups2Outlined";
import LocalLibraryOutlined from "@mui/icons-material/LocalLibraryOutlined";
import LockRounded from "@mui/icons-material/LockRounded";
import MicNoneOutlined from "@mui/icons-material/MicNoneOutlined";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import StyleOutlined from "@mui/icons-material/StyleOutlined";
import TaskAltOutlined from "@mui/icons-material/TaskAltOutlined";
import TranslateOutlined from "@mui/icons-material/TranslateOutlined";
import WorkOutlineOutlined from "@mui/icons-material/WorkOutlineOutlined";
import type { SvgIconComponent } from "@mui/icons-material";
import type { MissionStage, MissionTaskState, StageKey } from "./types";

export const KIND_ICON: Record<string, SvgIconComponent> = {
  warmup: TaskAltOutlined,
  talk: RecordVoiceOverOutlined,
  roleplay: MicNoneOutlined,
  pronounce: GraphicEqOutlined,
  write: EditNoteOutlined,
  game: ExtensionOutlined,
  lesson: SchoolOutlined,
  vocab: StyleOutlined,
  translate: TranslateOutlined,
  tutor: ChatOutlined,
  interview: WorkOutlineOutlined,
  classroom: Groups2Outlined,
  library: LocalLibraryOutlined,
  review: FactCheckOutlined,
};

export const STAGE_COLOR: Record<StageKey, string> = { easy: "#3f8a5a", medium: "#c98a1b", hard: "#b45f2b" };

function TaskRow({ t, n }: { t: MissionTaskState; n: number }) {
  const Icon = KIND_ICON[t.kind] ?? TaskAltOutlined;
  const pct = Math.round((t.have / Math.max(1, t.need)) * 100);
  const status = t.done ? "done" : t.current ? "now" : "locked";
  return (
    <Box
      component="li"
      aria-current={t.current ? "step" : undefined}
      sx={{ display: "flex", gap: 1.5, alignItems: "flex-start", p: { xs: 1.5, sm: 1.75 }, borderRadius: "18px", border: 1.5, borderColor: t.current ? "primary.main" : "divider", bgcolor: t.current ? "primaryContainer.main" : "transparent", opacity: t.locked ? 0.62 : 1, listStyle: "none" }}
    >
      <Box aria-hidden sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: t.done ? "#3f8a5a" : t.current ? "primary.main" : "surfaceContainerHigh", color: t.done || t.current ? "#fff" : "text.secondary" }}>
        {t.done ? <CheckRounded fontSize="small" /> : t.locked ? <LockRounded sx={{ fontSize: 18 }} /> : <Icon fontSize="small" />}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontWeight: 750, fontSize: 15.5, lineHeight: 1.3, overflowWrap: "anywhere" }}>
          <Box component="span" sx={{ color: "text.secondary", fontWeight: 700, mr: 0.75 }}>
            {n}.
          </Box>
          {t.title}
          <Box component="span" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
            {status === "done" ? " (done)" : status === "now" ? " (now)" : " (locked)"}
          </Box>
        </Typography>
        {(t.current || t.done) && t.hint && (
          <Typography color="text.secondary" sx={{ fontSize: 13.5, lineHeight: 1.4, mt: 0.25 }}>
            {t.hint}
          </Typography>
        )}
        {t.current && t.kind !== "warmup" && t.need > 1 && (
          <Box sx={{ mt: 1 }}>
            <Box role="progressbar" aria-valuemin={0} aria-valuemax={t.need} aria-valuenow={t.have} aria-label={`${t.have} of ${t.need} done`} sx={{ height: 8, borderRadius: 8, bgcolor: "surfaceContainerHigh", overflow: "hidden" }}>
              <Box sx={{ height: "100%", width: `${Math.max(pct, 4)}%`, borderRadius: 8, bgcolor: "primary.main", transition: "width .6s" }} />
            </Box>
            <Typography sx={{ fontSize: 12.5, mt: 0.5, fontWeight: 700, color: "text.secondary" }}>
              {t.have} of {t.need} done
            </Typography>
          </Box>
        )}
        {t.locked && (
          <Typography sx={{ fontSize: 12.5, mt: 0.25, color: "text.secondary" }}>Locked. Finish the task above first.</Typography>
        )}
      </Box>
      {t.current && t.kind !== "warmup" && (
        <Button component={Link} href={t.href} variant="contained" endIcon={<ArrowForwardRounded />} sx={{ flexShrink: 0, minHeight: 44, borderRadius: 999, textTransform: "none", fontWeight: 800, alignSelf: "center", display: { xs: "none", sm: "inline-flex" } }}>
          {t.have > 0 ? "Continue" : "Start"}
        </Button>
      )}
    </Box>
  );
}

/** The whole mission as a roadmap: Easy, Intermediate and Advanced, with the lock state of each task. */
export default function Journey({ stages }: { stages: MissionStage[] }) {
  let n = 0;
  return (
    <Stack spacing={2.25} component="ol" aria-label="Mission roadmap" sx={{ p: 0, m: 0, listStyle: "none" }}>
      {stages.map((s) => {
        const doneCount = s.tasks.filter((t) => t.done).length;
        return (
          <Box component="li" key={s.key} sx={{ listStyle: "none" }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", mb: 1, opacity: s.locked ? 0.75 : 1 }}>
              <Box aria-hidden sx={{ width: 12, height: 12, borderRadius: "50%", bgcolor: STAGE_COLOR[s.key], flexShrink: 0 }} />
              <Typography component="h3" sx={{ fontSize: 17, fontWeight: 850, letterSpacing: "-0.01em" }}>
                {s.label}
              </Typography>
              <Typography sx={{ fontSize: 13.5, color: "text.secondary", fontWeight: 700 }}>
                {s.done ? "All done ✓" : `${doneCount} of ${s.tasks.length}`}
              </Typography>
              {s.locked && <LockRounded aria-label="Locked" sx={{ fontSize: 17, color: "text.disabled", ml: "auto" }} />}
            </Stack>
            <Stack component="ol" spacing={1} sx={{ p: 0, m: 0 }}>
              {s.tasks.map((t) => (
                <TaskRow key={t.key} t={t} n={++n} />
              ))}
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}
