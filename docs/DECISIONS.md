# Decisions

1. **Two folders.** `frontend/` (student site and the admin console in one Next.js app, admin under `/admin`) and `backend/` (Next.js API-only), per the project owner. The Python inference service lives in `backend/ai-service/`. The frontend runs on port 3500 because 3000 is commonly taken.
2. **Same-origin proxy instead of CORS.** The frontend rewrites `/api/*` to the backend. Server-component fetches use `BACKEND_URL` and forward the cookie by hand.
3. **Separate cookies per audience.** `et_session` (students) and `et_admin` (admins), so an admin sign-in never changes a learner session. Admin login rejects non-admins with the generic credentials error.
4. **Material Design 3 via a custom MUI theme.** MUI is not natively M3, so the theme supplies M3 tonal colours, pill buttons, shape scale, surface containers and navigation drawer/bar. Switching to `@material/web` would be a larger rewrite.
5. **Provider adapters.** `backend/src/lib/providers/*` (llm, grammar, aiservice). Callers see only `chatJson`, `checkGrammar`, `translateKannadaToEnglish`, `translateEnglishToKannada`, `transcribe`, `synthesize`. Swap an engine by editing one file.
6. **Structured AI output.** `tutor.v1` contract in `contracts.ts`, Zod-validated; one repair retry, then a safe fallback that never invents a correction (only grammar-checker findings). Prompts are in `ai/prompts.ts`.
7. **No pronunciation score.** Pronunciation shows transcript word match plus an approximate syllable guide, with limitations stated in the UI and API.
8. **Mastery needs repetition.** Lesson mastered only when 4 of the last 5 answers are correct.
9. **Minutes are estimates.** Activity counts are measured; minutes use fixed per-activity estimates and are labelled "estimate".
10. **Mongoose models use explicit interfaces.** `InferSchemaType` on the full model file made `tsc` run out of memory.
11. **Mobile app deferred.** Not part of the requested folder structure. The REST API is client-agnostic and the web app is responsive; an Expo app can be added as a third folder later.
12. **Curriculum drafted, not educator-approved.** The PRD requires educator review (and Kannada gloss/hint review) before launch.
13. **No student login: guest learners.** The frontend `proxy.ts` calls `POST /api/v1/session/guest` on the first visit and stores an httpOnly cookie (one year). Trade-off: progress lives in that browser; Profile offers data export. Link prefetches and static files never create guests, and the endpoint is rate-limited per IP. Learners have no email or password; only admins do (partial unique index on email).
14. **Dev database.** `npm run dev` in `backend/` uses a reachable MongoDB if there is one, else an embedded persistent `mongodb-memory-server` instance (dev dependency only), and seeds when empty.
15. **XP, levels and badges are derived, not stored.** XP = per-activity points (effort, not accuracy) plus a bonus per mastered lesson, computed from Activity counts on each request, so it cannot drift. Level n starts at 50*(n-1)^2 XP.
16. **Animation.** `motion` (one dependency): enter-only page transitions via `template.tsx` (exit animations are unreliable across App Router routes), reduced motion honoured through `MotionConfig` and a CSS media query. Confetti is hand-written.
17. **Choices taken from the upstream READMEs.** Kokoro for English TTS (it has no Kannada voice), IndicConformer for Kannada STT when licensed, Silero VAD through faster-whisper, one IndicTrans2 checkpoint per direction, Qwen3 through Ollama with explicit `num_ctx`.
18. **Hosted LLM by default.** No local models are required: the tutor, writing coach, role-play and both translation directions use any OpenAI-compatible hosted API (`LLM_*`), Groq recommended for a free open-model start. Ollama, IndicTrans2, faster-whisper, Kokoro and LanguageTool remain optional upgrades behind the same adapters. Trade-off: learner text leaves the machine for the chosen provider.
