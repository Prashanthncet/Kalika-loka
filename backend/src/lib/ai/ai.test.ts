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

/** Ollama streaming mock: the first call streams `pieces` as NDJSON chunks; later calls answer like /api/chat (non-stream). */
const ollamaStream = (pieces: string[], ...later: string[]) => {
  const queue = [...later];
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    if (String(url).includes("/v2/check")) throw new Error("languagetool down");
    const streaming = JSON.parse(String(init?.body ?? "{}")).stream === true;
    if (!streaming) return new Response(JSON.stringify({ message: { content: queue.shift() ?? "" } }), { status: 200 });
    const enc = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const p of pieces) c.enqueue(enc.encode(JSON.stringify({ message: { content: p } }) + "\n"));
        c.enqueue(enc.encode(JSON.stringify({ done: true }) + "\n"));
        c.close();
      },
    });
    return new Response(body, { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
};

const events = async (res: Response) => (await res.text()).trim().split("\n").map((l) => JSON.parse(l) as { t: string; v?: string; data?: Record<string, unknown>; code?: string });

describe("streaming tutor", () => {
  const chunks = (s: string) => [s.slice(0, 15), s.slice(15, 40), s.slice(40)];

  it("streams deltas and ends with the validated contract plus extras", async () => {
    ollamaStream(chunks(good));
    const { prepareTutor, LooseTutor, settleTutor } = await import("./tutor");
    const { streamJson } = await import("../providers/stream");
    const p = await prepareTutor({ mode: "correct", learner, history: [], message: "Yesterday I go to college." });
    const seen: unknown[] = [];
    const ev = await events(
      streamJson(LooseTutor, p.msgs, "tutor:correct", async (out) => {
        const s = await settleTutor(out, p.msgs, "Yesterday I go to college.", p.matches, "tutor:correct");
        seen.push(s);
        return { parsed: undefined, raw: undefined, problem: undefined, ...s };
      }),
    );
    expect(ev.filter((e) => e.t === "delta").map((e) => e.v).join("")).toBe(good);
    const done = ev.at(-1)!;
    expect(done.t).toBe("done");
    expect((done.data!.result as { issues: { category: string }[] }).issues[0].category).toBe("verb_tense");
    expect(done.data!.degraded).toBe(false);
    expect(done.data).not.toHaveProperty("raw");
    expect(seen).toHaveLength(1);
  });

  it("repairs a contract miss once, then falls back safely without inventing a correction", async () => {
    const { settleTutor, LooseTutor } = await import("./tutor");
    const bad = LooseTutor.parse({ reply: 5 });
    expect(bad.parsed).toBeNull();
    ollama(good);
    const fixed = await settleTutor(bad, [], "Yesterday I go to college.", null, "t");
    expect(fixed.degraded).toBe(false);
    ollama("still not json");
    const fb = await settleTutor(bad, [], "I goes home.", null, "t");
    expect(fb.degraded).toBe(true);
    expect(fb.result.corrected).toBe("");
    expect(fb.result.confidence).toBe("low");
  });

  it("fills a missing original from the learner message", async () => {
    const { settleTutor, LooseTutor } = await import("./tutor");
    const r = await settleTutor(LooseTutor.parse({ reply: "Hi!" }), [], "hello", null, "t");
    expect(r.result.original).toBe("hello");
  });
});

describe("streaming translation", () => {
  it("rejects non-Kannada before any model call", async () => {
    const f = ollamaStream([]);
    const { prepareTranslation } = await import("./translate");
    await expect(prepareTranslation("hello")).rejects.toMatchObject({ code: "not_kannada" });
    expect(f).not.toHaveBeenCalled();
  });

  it("streams a lesson that validates against the translation contract", async () => {
    const lesson = JSON.stringify({ natural_english: "I went to college yesterday.", professional_english: "I attended college yesterday." });
    ollamaStream([lesson.slice(0, 20), lesson.slice(20)]);
    const { prepareTranslation } = await import("./translate");
    const { streamJson } = await import("../providers/stream");
    const { TranslationSchema } = await import("../contracts");
    const p = await prepareTranslation("ನಾನು ನಿನ್ನೆ ಕಾಲೇಜಿಗೆ ಹೋದೆ");
    expect(p.draft).toBeNull();
    const ev = await events(streamJson(TranslationSchema, p.msgs, "translate:teach", async () => ({ id: "x", engine: p.engine })));
    const done = ev.at(-1)!;
    expect(done.t).toBe("done");
    expect(done.data!.natural_english).toContain("college");
    expect(done.data!.try_prompt).toBeTruthy();
    expect(done.data!.id).toBe("x");
  });
});

describe("stream heartbeat", () => {
  it("sends a ping first and then passes the stream through unchanged", async () => {
    const { withHeartbeat } = await import("./heartbeat");
    const inner = new Response('{"t":"delta","v":"a"}\n{"t":"done","data":{}}\n', { headers: { "Content-Type": "application/x-ndjson" } });
    const out = withHeartbeat(inner);
    expect(out.headers.get("Content-Type")).toContain("ndjson");
    const lines = (await out.text()).trim().split("\n").map((l) => JSON.parse(l).t);
    expect(lines).toEqual(["ping", "delta", "done"]);
  });
});
