# AI English Tutor

Student-first English learning with Kannada support (see `AI_English_Tutor_PRD_and_Build_Prompts.docx`).

```
frontend/   Student site + admin console, one Next.js app (Material Design 3)   http://localhost:3500
              /            students (no login: a guest session is created on first visit)
              /admin       admin console (own sign-in at /admin/login)
backend/    REST API: Next.js route handlers + MongoDB                           http://localhost:3501
  ai-service/              Python FastAPI: IndicTrans2, faster-whisper, IndicConformer, Kokoro, Piper  :8000
docs/       SETUP.md, DECISIONS.md, PROJECT_STATUS.md
```

Port 3000 is deliberately not used (it is commonly taken by other Next.js projects).
The frontend never calls the backend cross-origin: it proxies `/api/*` to `BACKEND_URL`, so there is no CORS
and cookies stay first-party. Secrets exist only in `backend/`.

## Run it

Requires Node 20+. **MongoDB is optional for development**: if nothing listens on `127.0.0.1:27017`,
`npm run dev` in `backend/` starts an embedded MongoDB with persistent data in `backend/.data/db`
(first run downloads the mongod binary, about 100 MB) and seeds the starter content. To use your own
MongoDB just run it, or change `MONGODB_URI` in `backend/.env`.

`backend/.env` already exists for local development. On a fresh clone, copy `backend/.env.example` to
`backend/.env` and set a real `AUTH_SECRET` (32+ characters) and your own `ADMIN_PASSWORD`.

Two terminals (works in PowerShell and bash):

```
cd backend
npm install
npm run dev
```
```
cd frontend
npm install
npm run dev
```

Or, after both `npm install`s, one terminal from this folder: `node dev.mjs`.

Open http://localhost:3500. Admin: http://localhost:3500/admin/login (credentials from `backend/.env`).

AI features need one hosted LLM key, no local models: set `LLM_API_KEY` in `backend/.env` (Groq has a free key,
see `docs/SETUP.md`). Speech input and voices use the browser. Without a key the app stays usable and the AI
features show a clear "set LLM_API_KEY" message.

## Checks (from `backend/`, with both apps running)

```
npm run typecheck
npm run lint
npm test
node scripts/smoke.mjs
node scripts/ui-flow.mjs
node scripts/voice-flow.mjs
node scripts/responsive.mjs
```
The scripts sign in as the admin from `backend/.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
