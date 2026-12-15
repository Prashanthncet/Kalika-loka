# Setup

## Core
- Node 20+. MongoDB is optional in development: `npm run dev` in `backend/` starts an embedded, persistent one
  (`backend/.data/db`) when nothing listens on 27017. To use a real server: install MongoDB Community, run
  `docker compose up -d mongo` in `backend/`, or point `MONGODB_URI` at Atlas.
- `backend/.env` from `.env.example`. Generate `AUTH_SECRET` with
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `npm run dev` seeds an empty database automatically. `npm run seed` re-runs the idempotent seed (8 starter lessons,
  10 scenarios, a word bank, pronunciation targets) and creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (12+ characters).
- Students: http://localhost:3500 (no login). Admin: http://localhost:3500/admin/login.

## Free keys you need (only one)
| Key | Where | Needed for |
|---|---|---|
| `LLM_API_KEY` (Groq, free, no card) | https://console.groq.com/keys | Everything AI: translation from Kannada/Telugu/Hindi, tutor, role-play, interview feedback, writing coach |
Speech input and voices use the browser (Chrome or Edge; `kn-IN`, `te-IN`, `hi-IN`, `en-IN`), so they need no key. MongoDB: the dev database is embedded or your own Atlas free cluster (`MONGODB_URI`). Everything else in this file is an optional upgrade.

## AI: hosted by default, no local models
Put a key in `backend/.env` and restart the backend:

```
LLM_PROVIDER=openai
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_API_KEY=<your key>
LLM_MODEL=openai/gpt-oss-120b
```

| Option | Why |
|---|---|
| **Groq** (recommended start) | Free key without a card, very fast, hosts open models (Llama 3.3 70B, Qwen). Free tier is rate-limited, fine for development and a small class |
| **OpenRouter** | One key, many models including Claude and free community models: change `LLM_BASE_URL` and `LLM_MODEL` |
| Claude via OpenRouter or Anthropic-compatible gateway | Best explanations and Kannada, paid per use |
| Together / Mistral | Other OpenAI-compatible hosts, same three variables |

The Admin > Providers page checks that the key is accepted. Student text is sent to the provider you choose: read its data policy before real students use it.

| Capability | Default (no install) | Optional self-hosted upgrade |
|---|---|---|
| Tutor, writing, roleplay, grammar | hosted LLM above | Ollama: `LLM_PROVIDER=ollama`, `ollama pull qwen3:4b-instruct` (hybrid tags such as `qwen3:8b` need `OLLAMA_DISABLE_THINKING=true`; `num_ctx` is always sent, per the Qwen3 README) |
| Kannada to English, English to Kannada | hosted LLM (`TRANSLATION_PROVIDER=llm`) | IndicTrans2 in `backend/ai-service` (`TRANSLATION_PROVIDER=indictrans2`), one checkpoint per direction, better Kannada |
| Speech to text | the browser's own recogniser (Chrome/Edge) | faster-whisper with Silero VAD in ai-service; IndicConformer for Kannada (gated model, `INDIC_CONFORMER_MODEL`) |
| Text to speech | the browser's voices (voice picker in the top bar) | Kokoro in ai-service (`pip install kokoro soundfile` + espeak-ng); Piper fallback. No Kannada voice exists in Kokoro |
| Grammar grounding | none (the LLM corrects) | self-hosted LanguageTool server: set `LANGUAGETOOL_URL`. Do not point app traffic at the public LanguageTool endpoint |

Set `AI_SERVICE_TOKEN` to the same value in `backend/.env` and the ai-service environment.

## Privacy defaults
Microphone use needs explicit consent (stored on the profile). Audio is forwarded in memory to the speech
service, transcribed and discarded; nothing is persisted. Users can export or delete all their data in Profile.

## Production notes
- Serve behind HTTPS and set `BACKEND_URL` for the frontend at build time (rewrites are compiled in). Cookies are `Secure` in production, so plain-HTTP LAN access will not keep a session.
- Students are anonymous guests identified by a one-year httpOnly cookie. Clearing site data, or using another browser or device, starts a new learner. Profile lets them download or delete their data.
- The rate limiters are in-memory per instance; use Redis before running multiple backend instances.
- Put the backend behind a proxy that sets `X-Forwarded-For` honestly.
