<div align="center">

<img src="docs/assets/hero.svg" alt="Kalika Loka — ಕಲಿಕಾ ಲೋಕ. Speak English with confidence: a voice-first English tutor for Kannada speakers that runs fully offline." width="100%" />

<p>
  <img alt="Runs offline" src="https://img.shields.io/badge/runs-fully%20offline-24160f?style=flat-square" />
  <img alt="Ollama" src="https://img.shields.io/badge/AI-Ollama%20·%20qwen3%3A4b-b45f2b?style=flat-square" />
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-1b1511?style=flat-square" />
  <img alt="MUI 9" src="https://img.shields.io/badge/MUI-9-4f7a5a?style=flat-square" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-embedded%20in%20dev-4f7a5a?style=flat-square" />
  <img alt="Tests" src="https://img.shields.io/badge/unit%20tests-163%20passing-b45f2b?style=flat-square" />
</p>

**Kalika Loka** (ಕಲಿಕಾ ಲೋಕ, *"world of learning"*) is an English tutor for Kannada-speaking college students.<br/>
You talk to it, it answers out loud, it corrects one thing at a time, and it remembers what you keep getting wrong.<br/>
**No account, no API key, no internet**: the language model runs on your own computer through Ollama.

</div>

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✦ What's inside

<table>
<tr>
<td width="50%" valign="top">

### 🗣️ Talk, out loud
A voice-first conversation. Speak (browser speech recognition) or type, hear the reply (browser voices), and get **one** gentle correction per turn. Every session ends with a short review: words per minute, filler words, new words used, and the corrections, which are saved to your **Mistake book**.

### 🧭 My path
A **12-minute adaptive level test** (no AI needed) gives a CEFR level from A1 to C1. You then get a **week-by-week study plan** for your goal (college, interviews, placements, daily talk, presentations), with daily tasks linked to the right page. There is also a **mastery map** and an `.ics` calendar export.

### 🏫 AI Classroom
Type any topic. **Ms. Kavya** teaches it scene by scene, with slides, a whiteboard and a quiz. Classmates **Arjun** and **Meera** ask the questions you were too shy to ask, and you can raise your hand at any time. There is also a **Debate** mode against Rohan. Lessons can be exported as a single offline HTML file.

### 📚 Library
Upload a PDF, TXT or MD file, or paste a news article. It is split into passages and embedded locally (`nomic-embed-text`). You can then **ask questions with cited sources**, read with a helper beside you, turn a passage into a **study chapter** and a **quiz**, and keep a **Notebook**.

</td>
<td width="50%" valign="top">

### 🎭 Role-play
30 scenarios, including 14 set in India: placement interview, bank counter, auto-rickshaw, hostel warden, a team stand-up and more. Each scenario has a goal and target phrases, and the report tells you whether you met the goal.

### 🔊 Pronounce
48 **minimal pairs** for sounds Kannada speakers often mix up (v/w, s/sh, z/s/j, th/t, f/p, short and long vowels), with tips in Kannada. It also has dictation and a word-by-word comparison. It says plainly that this is **not** an accent score.

### ✍️ Write
**Coach** mode never writes for you. It finds the stage your draft is at (blank page → outline → draft → revision) and gives one next step per round. **Quick feedback** checks any paragraph.

### 🎮 Games and 🃏 Flashcards
Error Detective, Sentence Order and Vocabulary Pairs come from a built-in bank, so they work without the AI. Flashcards use spaced repetition, with a Daily 5, a phrasebook and an **Anki CSV export**.

### 🧠 Mistake book and tutor memory
Corrections come back for review on a spaced schedule (1 · 3 · 7 · 14 · 30 days). The tutor keeps a short memory of your goals and weak spots, which you can see, edit or wipe in Profile.

</td>
</tr>
</table>

Also included:
- a **tutor chat** and **Kannada ⇄ English translate-and-teach**, both streaming word by word;
- **lessons** with mastery;
- **progress** with XP, levels and badges;
- **dark mode**;
- an **admin console**;
- a **full data export and delete**.

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✦ A look around

| Home | Home, dark |
|---|---|
| <img src="docs/assets/screens/dashboard.png" alt="Dashboard" /> | <img src="docs/assets/screens/dashboard-dark.png" alt="Dashboard in dark mode" /> |
| **My path** | **AI Classroom** |
| <img src="docs/assets/screens/path.png" alt="My path" /> | <img src="docs/assets/screens/classroom.png" alt="Classroom" /> |
| **Library** | **Games** |
| <img src="docs/assets/screens/library.png" alt="Library" /> | <img src="docs/assets/screens/games.png" alt="Games" /> |
| **Talk** | **Mistake book** |
| <img src="docs/assets/screens/talk.png" alt="Talk" /> | <img src="docs/assets/screens/mistakes.png" alt="Mistake book" /> |
| **Write** | **Pronounce** |
| <img src="docs/assets/screens/write.png" alt="Write" /> | <img src="docs/assets/screens/pronounce.png" alt="Pronounce" /> |

<p align="center">
  <img src="docs/assets/screens/mobile-dashboard.png" alt="Home on a phone" width="260" />
  &nbsp;&nbsp;
  <img src="docs/assets/screens/mobile-talk.png" alt="Talk on a phone" width="260" />
</p>

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✦ How it fits together

```mermaid
flowchart LR
  subgraph Browser
    UI["Next.js 16 + MUI 9<br/>editorial theme · :3500"]
    STT["Web Speech API<br/>(listen)"]
    TTS["speechSynthesis<br/>(speak)"]
  end
  subgraph Backend[":3501 · Next.js API routes"]
    API["/api/v1/*<br/>zod · jose cookies"]
    STREAM["NDJSON streams<br/>delta · done · ping"]
    RAG["Library RAG<br/>chunks + cosine"]
  end
  DB[("MongoDB<br/>embedded in dev")]
  OLLAMA["Ollama<br/>qwen3:4b-instruct<br/>nomic-embed-text"]

  UI -- "same-origin /api proxy" --> API
  STT --> UI
  UI --> TTS
  API --> DB
  API --> STREAM --> UI
  API --> OLLAMA
  RAG --> OLLAMA
  RAG --> DB
```

- **Streaming everywhere.**
  - Tutor, translate, talk, role-play, classroom and library replies stream as NDJSON (`{"t":"delta"}` … `{"t":"done"}`).
  - A heartbeat `ping` every 10 s keeps slow CPU replies alive through the proxy.
  - The client parses partial JSON, so cards fill in while the model is still writing.
- **Structured and checked.** Every AI reply is validated with zod. A bad reply gets one repair attempt, then a safe fallback that never invents a correction.
- **Guest learners.** No student sign-up. A session cookie is created on the first visit, and Profile can export or delete everything.

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✦ Run it (fully offline)

**1. Install [Ollama](https://ollama.com) and pull two small models** (about 2.8 GB):

```bash
ollama pull qwen3:4b-instruct
ollama pull nomic-embed-text
```

**2. Start the app** (Node 20+). MongoDB is optional in development: if nothing is listening on `127.0.0.1:27017`, an embedded MongoDB starts and the starter content is seeded automatically.

```bash
cd backend
cp .env.example .env      # then set AUTH_SECRET and ADMIN_PASSWORD
npm install
npm run dev               # API on http://localhost:3501
```
```bash
cd frontend
npm install
npm run dev               # app on http://localhost:3500
```

Or run `node dev.mjs` from the repo root once both installs are done. Open **http://localhost:3500**. The admin console is at `/admin/login`; its credentials come from `backend/.env`.

> **Speed, honestly.** On a laptop CPU without a GPU, a 4B model writes about 5–10 words a second. A full reply takes **20–60 s**, and a classroom scene can take longer. Everything streams, so you can start reading at once. A GPU makes it much faster.

<details>
<summary><b>Prefer a hosted model?</b></summary>

In `backend/.env`, set `LLM_PROVIDER=openai` and fill in `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL`. Any OpenAI-compatible API works, and Groq has a free key. Learner text then leaves the machine and goes to that provider.
</details>

<details>
<summary><b>Environment keys</b></summary>

| Key | Default | What it does |
|---|---|---|
| `LLM_PROVIDER` | `ollama` | `ollama` (local) or `openai` (any compatible API) |
| `OLLAMA_MODEL` | `qwen3:4b-instruct` | chat model |
| `OLLAMA_EMBED_MODEL` | `nomic-embed-text` | Library search |
| `OLLAMA_KEEP_ALIVE` | `30m` | keeps the model loaded between replies |
| `OLLAMA_NUM_CTX` | `4096` | context window |
| `MONGODB_URI` | local `english_tutor` | falls back to an embedded MongoDB in dev |
</details>

## ✦ Checks

From `backend/`, with both apps running:

```bash
npm run typecheck && npm run lint && npm test   # 163 unit tests
node --env-file=.env scripts/smoke.mjs          # API journey
node --env-file=.env scripts/ui-flow.mjs        # real browser
node --env-file=.env scripts/voice-flow.mjs     # fake microphone
node --env-file=.env scripts/responsive.mjs     # 320 → 1920 px, no overflow
```

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✦ Standing on the shoulders of

Kalika Loka re-implements ideas from these projects in its own code, for an offline, Kannada-first setting. No code was copied.

| Project | Idea we took | Licence |
|---|---|---|
| [HKUDS/DeepTutor](https://github.com/HKUDS/DeepTutor) | Document library with cited Q&A, guided learning from your own material, notebook, tutor memory | Apache-2.0 |
| [THU-MAIC/OpenMAIC](https://github.com/THU-MAIC/OpenMAIC) | Multi-agent classroom (teacher + AI classmates), scene-based lessons, whiteboard, debate, offline export | MIT |
| [mauroturner/local-ai-english-tutor](https://github.com/mauroturner/local-ai-english-tutor) | Fully local voice tutor loop: listen → think → speak | ideas only |
| [ArtCC/freelingo](https://github.com/ArtCC/freelingo) | Placement test, study plan, games and streaks | AGPL-3.0, ideas only |
| [utsabpanta/ai-tutoring](https://github.com/utsabpanta/ai-tutoring) | Adaptive questioning and progress tracking | MIT |
| [speaktosi/ai-english-tutor](https://github.com/speaktosi/ai-english-tutor) | Conversation practice with end-of-session feedback | ideas only |

More in [`docs/SETUP.md`](docs/SETUP.md), [`docs/DECISIONS.md`](docs/DECISIONS.md) and [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

<div align="center">
<br/>
<sub><i>ಕಲಿಯುತ್ತಾ ಇರಿ</i>, keep learning.</sub>
</div>
