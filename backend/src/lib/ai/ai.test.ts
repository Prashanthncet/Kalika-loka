import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules(); // env() is cached per module instance
  process.env.MONGODB_URI = "mongodb://127.0.0.1:1/none"; // usage tracking failures are swallowed
  process.env.AUTH_SECRET = "x".repeat(40);
  process.env.TRANSLATION_PROVIDER = "llm";
  process.env.LLM_PROVIDER = "ollama"; // these tests mock the Ollama response shape
  process.env.LANGUAGETOOL_URL = "http://lt.test"; // grammar grounding is opt-in; mocked as down below
});
afterEach(() => vi.unstubAllGlobals());

const ollama = (...contents: string[]) => {
  const queue = [...contents];
  const fn = vi.fn(async (url: string) => {
    if (String(url).includes("/v2/check")) throw new Error("languagetool down");
    return new Response(JSON.stringify({ message: { content: queue.shift() ?? "" } }), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
};

const good = JSON.stringify({
  reply: "Good try!",
  original: "Yesterday I go to college.",
  corrected: "Yesterday, I went to college.",
  natural_alternative: "I went to college yesterday.",
  issues: [{ category: "verb_tense", span: "go", replacement: "went", explanation_simple: "Yesterday is past.", example: "I went home." }],
  encouragement: "Nice!",
  retry_prompt: "Try another sentence.",
  confidence: "high",
});

const learner = { level: "beginner", goal: "college", supportLanguage: "kn" };

describe("tutor contract", () => {
  it("accepts a valid contract and keeps issues", async () => {
    ollama(good);
    const { runTutor } = await import("./tutor");
    const r = await runTutor({ mode: "correct", learner, history: [], message: "Yesterday I go to college." });
    expect(r.degraded).toBe(false);
    expect(r.result.issues[0].category).toBe("verb_tense");
    expect(r.grammarEngine).toBe("unavailable");
  });

  it("repairs invalid JSON once", async () => {
    const f = ollama("not json at all", good);
    const { runTutor } = await import("./tutor");
    const r = await runTutor({ mode: "correct", learner, history: [], message: "Yesterday I go to college." });
    expect(r.degraded).toBe(false);
    expect(f).toHaveBeenCalledTimes(3); // grammar check + chat + repair
  });

  it("falls back safely (no invented correction) after two invalid outputs", async () => {
    ollama("nope", '{"reply": 5}');
    const { runTutor } = await import("./tutor");
    const r = await runTutor({ mode: "correct", learner, history: [], message: "I goes home." });
    expect(r.degraded).toBe(true);
    expect(r.result.corrected).toBe("");
    expect(r.result.confidence).toBe("low");
  });

  it("surfaces a provider outage instead of faking output", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    const { runTutor } = await import("./tutor");
    await expect(runTutor({ mode: "explain", learner, history: [], message: "articles" })).rejects.toMatchObject({ provider: "Ollama" });
  });
});

describe("hosted llm adapter", () => {
  it("sends an OpenAI-style request with the API key and parses choices[0]", async () => {
    vi.resetModules();
    process.env.LLM_PROVIDER = "openai";
    process.env.LLM_API_KEY = "test-key";
    const fn = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"a":1}' } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fn);
    const { chatJson } = await import("../providers/llm");
    const { z } = await import("zod");
    const out = await chatJson(z.object({ a: z.number() }), [{ role: "user", content: "x" }], "t");
    expect(out.a).toBe(1);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });
  it("reports a missing API key as a provider problem, without calling out", async () => {
    vi.resetModules();
    process.env.LLM_PROVIDER = "openai";
    delete process.env.LLM_API_KEY;
    const fn = vi.fn();
    vi.stubGlobal("fetch", fn);
    const { chatJson } = await import("../providers/llm");
    const { z } = await import("zod");
    await expect(chatJson(z.object({}), [{ role: "user", content: "x" }], "t")).rejects.toMatchObject({ provider: "Language model" });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("translation", () => {
  it("rejects text without Kannada script", async () => {
    const { translateAndTeach } = await import("./translate");
    await expect(translateAndTeach("hello there")).rejects.toMatchObject({ code: "not_kannada" });
  });

  it("LLM-only mode returns a validated lesson and no machine draft", async () => {
    ollama(JSON.stringify({ natural_english: "I went to college yesterday.", professional_english: "I attended college yesterday.", phrases: [{ kannada: "ನಿನ್ನೆ", english: "yesterday" }] }));
    const { translateAndTeach } = await import("./translate");
    const r = await translateAndTeach("ನಾನು ನಿನ್ನೆ ಕಾಲೇಜಿಗೆ ಹೋದೆ");
    expect(r.draft).toBeNull();
    expect(r.engine).toBe("tutor LLM only");
    expect(r.natural_english).toContain("college");
    expect(r.try_prompt.length).toBeGreaterThan(0);
  });
});
