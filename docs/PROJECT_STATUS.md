# Project status

## Stages
- [x] 1 Foundation: M3 theme, responsive shells, guest sessions + admin auth, onboarding/profile, health
- [x] 2 Grammar Lab: 8 seeded lessons, quizzes, retry on wrong answers, mastery, admin lesson/question CRUD
- [x] 3 AI tutor: Ollama adapter, `tutor.v1` contract + repair/fallback, LanguageTool grounding, chat history
- [x] 4 Kannada translator: IndicTrans2 both directions, tutor rewrite (natural/professional/phrases/vocab/grammar note), retry activity, saved phrases, history
- [x] 5 Voice: recorder with consent/timer/cancel/retry, upload validation, faster-whisper (+ optional IndicConformer), Kokoro/Piper TTS with browser fallback
- [x] 6 Speaking scenarios (10), writing coach, vocabulary + spaced repetition + daily 5
- [x] 7 Progress/analytics (skill evidence, weekly, repeated mistakes), pronunciation practice (no score)
- [x] 8 Hardening: rate limits, data export/delete, feature kill switches, provider health, Docker Compose for services
- [x] 9 Restructure and polish: two folders (frontend incl. admin, backend), no student login, embedded dev MongoDB, XP/levels/badges, animated UI
- [x] 10 Akshara Loka v2: editorial redesign; offline Ollama by default; streaming replies; My path (level test, plan, mastery map, calendar); Talk with session review, Mistake book and tutor memory; 14 Indian role-plays, minimal pairs and dictation; writing coach, games, phrasebook and Anki export; AI Classroom with debate; Library with cited Q&A, chapters, quizzes and notebook
- [ ] Expo mobile app (deferred, see DECISIONS #11)

## Verified (dev servers via `npm run dev`, embedded MongoDB, Windows)
- Unit tests 20/20 (grading, mastery, SRS, transcript compare, syllables, streak, XP/levels/badges, AI contract repair/fallback, translation, validators).
- `scripts/smoke.mjs` 48/48 through the frontend origin: guest session, no student register route, profile name, lessons/mastery, vocabulary/SRS, consent and upload validation, admin CRUD, kill switch, export, deletion.
- `scripts/ui-flow.mjs` (real Chrome): no login page, guest first visit, onboarding, quiz, every page, tutor error state, vocabulary, admin sign-in and lesson editor.
- `scripts/voice-flow.mjs` (real Chrome, fake microphone): consent, recording timer, cancel, upload error + retry, pronunciation compare, admin save and validation.
- `scripts/responsive.mjs`: no horizontal overflow at 320/390/480/768/1024/1440/1920px on all student and admin pages.
- Typecheck, lint and production build for both apps. The database persists across backend restarts and is not re-seeded.
- Bugs found and fixed this round: a proxy matcher that skipped `/dashboard` (direct visits got no guest session), and a redirect loop when the guest bootstrap failed.

## NOT verified (needs the real services)
- Ollama/Qwen3 output quality, LanguageTool grounding, IndicTrans2 (both directions), faster-whisper, IndicConformer, Kokoro and Piper output. Adapters, request shapes (taken from the READMEs) and failure paths are implemented and tested; live model output is not. Ollama, Java, Docker and the Python models are not installed on the dev machine.
- IndicConformer usage follows its model card from memory: the Hugging Face page is gated and could not be read here.
- Kannada glosses/hints and the starter curriculum need educator review.
- `backend/docker-compose.yml` was never run (Docker is not installed).
- Production mode (`next start`) was built but not browser-tested; production cookies are `Secure`, so use HTTPS beyond localhost.
- Animations were checked in screenshots and real-Chrome flows, not on physical phones.

## Round 10 (Akshara Loka v2), verified on Windows, 16 GB RAM, CPU-only Ollama (qwen3:4b-instruct, nomic-embed-text)
- `npm test` 163/163 (16 files); typecheck and lint clean in both apps.
- `scripts/smoke.mjs` 50/50.
- `scripts/ui-flow.mjs`: all student-page checks pass after updating two selectors for the new Write and Vocabulary tabs. The run was cut short in the admin part by a low-memory stop on the dev machine.
- `voice-flow.mjs` and `responsive.mjs` did not finish this round: the dev servers were stopped for low memory. Separately, a 16-page tour at 1440 and 390 px found no horizontal overflow and no page errors.
- Each new area was exercised against live Ollama during the build (streamed tutor, talk, role-play, classroom scene, library ask, writing coach, AI game items).

## Round 10, NOT verified / known limits
- Speed: 20–60 s per AI reply on CPU (classroom scenes longer). Streaming and a heartbeat keep the UI responsive.
- Quality of a 4B model: Kannada output is weak (hints are filtered to Kannada script), AI-generated game items can be wrong and are labelled so, and role-play can drift.
- Not tested live: a real microphone (only a fake device), PDF upload over HTTP in a browser (ingest was unit- and API-tested), scanned PDFs (no OCR, said in the UI).
- The admin console does not yet list classroom lessons or library documents.
