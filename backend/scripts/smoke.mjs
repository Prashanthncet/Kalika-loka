// End-to-end smoke test through the frontend origin (its /api rewrite proxies to the backend).
// Usage: node scripts/smoke.mjs   (needs backend:3501 and frontend:3500 running; `npm run dev` seeds the DB)
import "dotenv/config";
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (backend/.env) before running this script.");
  process.exit(2);
}
const FRONT = process.env.FRONT ?? "http://localhost:3500";
const ADMIN = FRONT; // admin lives in the same Next.js app; cookies are separate (et_admin vs et_session)
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

let pass = 0;
let fail = 0;
const check = (name, ok, extra = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  -> " + extra}`);
};

function client(base) {
  let cookie = "";
  return async (path, { method = "GET", json, form } = {}) => {
    const res = await fetch(base + "/api/v1" + path, {
      method,
      headers: { ...(json ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
      body: form ?? (json ? JSON.stringify(json) : undefined),
      redirect: "manual",
    });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      if (pair.endsWith("=") || /max-age=0/i.test(c) || /expires=Thu, 01 Jan 1970/i.test(c)) cookie = "";
      else cookie = pair;
    }
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { status: res.status, data, res };
  };
}

const s = client(FRONT);

let r = await s("/me");
check("no session yet -> 401 (the browser proxy creates the guest)", r.status === 401);
r = await s("/auth/register", { method: "POST", json: { name: "x", email: "a@b.com", password: "password123" } });
check("student registration no longer exists", r.status === 404);
r = await s("/session/guest", { method: "POST" });
check("guest session created", r.status === 201, JSON.stringify(r.data));
r = await s("/me");
check("guest cookie works through rewrite (/me)", r.status === 200 && r.data.guest === true && r.data.name === "Learner", JSON.stringify(r.data));
r = await s("/me/profile", { method: "PATCH", json: { name: "Smoke Student", supportLanguage: "kn", level: "beginner", goal: "college", dailyTargetMinutes: 15 } });
check("onboarding profile saved (with name)", r.status === 200);
r = await s("/me");
check("name persisted", r.data.name === "Smoke Student" && r.data.onboardingComplete === true);
const g2 = client(FRONT);
await g2("/session/guest", { method: "POST" });
r = await g2("/me");
check("a second guest is a separate learner", r.status === 200 && r.data.id !== (await s("/me")).data.id);

// Grammar: wrong answers -> retry; 5 of 6 correct on 'be-verbs' -> mastered only after repeated success
r = await s("/lessons/be-verbs");
check("lesson detail hides answers", r.status === 200 && r.data.questions.length >= 5 && !("answer" in r.data.questions[0]));
const qs = r.data.questions;
const all = await s("/lessons");
check("communication lessons are available", all.data.lessons.filter((l) => l.topic === "Communication").length >= 7);
check("14+ lessons and 16 scenarios", all.data.lessons.length >= 15 && (await s("/speaking/scenarios")).data.scenarios.length >= 16);
const answers = { "I ___ a college student.": "am", "She ___ my friend.": "is", "We ___ in class now.": "are", "My parents ___ at home. (am / is / are)": "are", "It ___ a good book. (am / is / are)": "is", "You ___ very kind. (am / is / are)": "are" };
let last;
for (const q of qs) {
  last = await s("/lessons/be-verbs/attempts", { method: "POST", json: { questionId: q.id, answer: answers[q.prompt] ?? "x" } });
}
check("5+ correct recent answers -> mastered", last.data.mastered === true, JSON.stringify(last.data));
r = await s("/lessons/be-verbs/attempts", { method: "POST", json: { questionId: qs[0].id, answer: "is" } });
check("wrong answer returns explanation + retry question", r.data.correct === false && !!r.data.explanation && !!r.data.retryQuestionId);

// AI providers: expected 503 when not running (honest failure, not a fake result)
r = await s("/tutor/chat", { method: "POST", json: { mode: "correct", message: "Yesterday I go to college" } });
check("tutor: provider_unavailable or valid contract", r.status === 503 ? r.data.error.code === "provider_unavailable" : r.status === 200 && Array.isArray(r.data.result?.issues), JSON.stringify(r.data).slice(0, 200));
console.log(`      tutor status: ${r.status}`);
r = await s("/translate", { method: "POST", json: { text: "hello" } });
check("translate rejects non-Kannada input", r.status === 400 && r.data.error.code === "not_kannada");
r = await s("/translate/english", { method: "POST", json: { text: "ನಾನು" } });
check("english->kannada rejects Kannada input", r.status === 400 && r.data.error.code === "not_english");
r = await s("/translate/english", { method: "POST", json: { text: "I went to college yesterday" } });
check("english->kannada: 503 if service down, else 200", r.status === 503 || (r.status === 200 && !!r.data.kannada), JSON.stringify(r.data).slice(0, 200));
r = await s("/translate", { method: "POST", json: { text: "ನಾನು ನಿನ್ನೆ ಕಾಲೇಜಿಗೆ ಹೋದೆ" } });
check("translate accepts Kannada (503 if service down, else 200)", r.status === 503 || r.status === 200, JSON.stringify(r.data).slice(0, 200));
console.log(`      translate status: ${r.status}`);

// Speech: consent + validation
const fd = () => {
  const f = new FormData();
  f.set("audio", new Blob([new Uint8Array(1000)], { type: "audio/webm" }), "a.webm");
  return f;
};
r = await s("/speech/transcribe", { method: "POST", form: fd() });
check("speech requires consent", r.status === 403 && r.data.error.code === "consent_required");
await s("/me/consent", { method: "PATCH", json: { audioConsent: true } });
const bad = new FormData();
bad.set("audio", new Blob([new Uint8Array(100)], { type: "text/plain" }), "a.txt");
r = await s("/speech/transcribe", { method: "POST", form: bad });
check("speech rejects non-audio MIME", r.status === 415, JSON.stringify(r.data));
r = await s("/speech/transcribe", { method: "POST", form: fd() });
check("speech: 503 when service down (or 200)", r.status === 503 || r.status === 200, JSON.stringify(r.data).slice(0, 200));
console.log(`      transcribe status: ${r.status}`);

// Vocabulary + SRS
r = await s("/vocabulary", { method: "POST", json: { word: "Confident", meaning: "sure of yourself", kannada: "ಆತ್ಮವಿಶ್ವಾಸ" } });
check("vocab add (lowercased)", r.status === 201 && r.data.word === "confident");
const vid = r.data.id;
r = await s("/vocabulary/due");
check("new word is due", r.data.items.some((i) => i.id === vid));
r = await s(`/vocabulary/${vid}/review`, { method: "POST", json: { quality: 4 } });
check("review schedules next date", r.status === 200 && r.data.intervalDays === 1);
r = await s("/vocabulary/due");
check("reviewed word no longer due", !r.data.items.some((i) => i.id === vid));

// Speaking session create (no LLM needed), pronunciation, progress
r = await s("/speaking/scenarios");
check("10 scenarios seeded", r.data.scenarios.length >= 10);
r = await s("/speaking/sessions", { method: "POST", json: { scenarioId: r.data.scenarios[0].id } });
check("speaking session starts with an opening question", r.status === 200 && !!r.data.opening);
r = await s("/pronunciation/targets");
check("pronunciation targets include syllable guide", r.data.targets?.[0]?.syllables?.length > 0);
r = await s("/progress/summary");
check("progress summary has skills + note", !!r.data.skills && r.data.skills.grammar.answers >= 6);
r = await s("/learning/today");
check("today: streak >= 1 after activity", r.data.streak >= 1);
check("today: XP, level and 8 badges derived from activity", r.data.xp > 0 && r.data.level >= 1 && r.data.badges.length === 8 && r.data.badges.find((b) => b.id === "lesson_master").earned === true, JSON.stringify(r.data).slice(0, 200));
r = await s("/feedback", { method: "POST", json: { kind: "tutor", helpful: true } });
check("feedback accepted", r.status === 200);

// Isolation & admin separation
r = await s("/admin/stats");
check("student cannot use admin API", r.status === 401);
const a = client(ADMIN);
r = await a("/admin/auth/login", { method: "POST", json: { email: "someone@example.com", password: "password123" } });
check("unknown credentials rejected at admin login", r.status === 401);
r = await a("/admin/auth/login", { method: "POST", json: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
check("admin login via admin rewrite", r.status === 200, JSON.stringify(r.data));
r = await a("/admin/stats");
check("admin stats", r.status === 200 && r.data.students >= 1, JSON.stringify(r.data));
r = await a("/admin/lessons");
check("admin lists lessons incl. question counts", r.status === 200 && r.data.items.length >= 8);
const created = await a("/admin/lessons", { method: "POST", json: { slug: `smoke-${Date.now()}`, title: "Smoke lesson", level: "beginner", topic: "Test", order: 99, explanation: "Body", published: false } });
check("admin creates lesson", created.status === 201);
const lid = created.data.id;
r = await a(`/admin/lessons/${lid}/questions`, { method: "POST", json: { type: "mcq", prompt: "2+2?", options: ["3", "4"], answer: "4", explanation: "Maths" } });
check("admin adds MCQ", r.status === 201);
r = await a(`/admin/lessons/${lid}/questions`, { method: "POST", json: { type: "mcq", prompt: "bad", options: ["a"], answer: "z", explanation: "x" } });
check("invalid MCQ rejected", r.status === 400);
r = await s("/admin/lessons/" + lid);
check("student cannot read admin lesson", r.status === 401);
r = await a(`/admin/lessons/${lid}`, { method: "DELETE" });
check("admin deletes lesson", r.status === 200);
r = await a("/admin/providers");
check("admin provider status lists 3 providers", r.status === 200 && r.data.status.length === 3);
console.log("      " + r.data.status.map((p) => `${p.name}:${p.ok ? "up" : "down"}`).join("  "));
r = await a("/admin/flags", { method: "PUT", json: { flag: "writing", enabled: false } });
check("admin can disable a feature", r.status === 200 && r.data.flags.writing === false);
r = await s("/writing/feedback", { method: "POST", json: { kind: "paragraph", text: "This is a sample paragraph for testing." } });
check("disabled feature returns feature_disabled", r.status === 503 && r.data.error.code === "feature_disabled", JSON.stringify(r.data));
await a("/admin/flags", { method: "PUT", json: { flag: "writing", enabled: true } });
r = await a("/admin/me");
check("admin /me", r.status === 200);
r = await a("/admin/auth/logout", { method: "POST" });
r = await a("/admin/me");
check("admin logout clears admin cookie", r.status === 401);
r = await s("/me");
check("student session unaffected by admin logout", r.status === 200);

// Data rights
r = await s("/me/data");
check("export contains profile", r.status === 200 && r.data.profile?.name === "Smoke Student");
r = await s("/me/data", { method: "DELETE" });
check("account deletion", r.status === 200);
r = await s("/me");
check("deleted account cannot authenticate", r.status === 401);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
