# Project rules

## Responsive check (automatic)
After building or changing ANY page or UI component (in `frontend/` or `admin/`), always invoke the
`responsive-device-check` skill (`.claude/skills/responsive-device-check/SKILL.md`) before saying the work is done.
Do not wait to be asked. Fix any overflow or layout problems it finds, then re-run.
