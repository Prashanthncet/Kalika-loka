import { describe, expect, it, vi } from "vitest";

const env = { LLM_BASE_URL: "https://generativelanguage.googleapis.com/v1beta/openai", LLM_API_KEY: "k1", LLM_API_KEY_2: "", TTS_MODEL: "main-tts" };
const pcm = Buffer.alloc(4800, 1).toString("base64"); // 0.1 s of 24 kHz 16-bit audio

class FakeProviderError extends Error {
  constructor(
    public provider: string,
    public hint: string,
    public cause?: unknown,
  ) {
    super(hint);
  }
}

/** Loads gemini-tts.ts fresh with a fake env and a fake HTTP layer; `answer(model)` returns "ok" or an error status. */
async function load(answer: (model: string, n: number) => "ok" | number) {
  vi.resetModules();
  const calls: { model: string; voice: string }[] = [];
  vi.doMock("../env", () => ({ env: () => env }));
  vi.doMock("./http", () => ({
    ProviderError: FakeProviderError,
    providerFetch: async (url: string, o: { json: { generationConfig: { speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: string } } } } } }) => {
      const model = decodeURIComponent(/models\/([^:]+):/.exec(url)![1]);
      calls.push({ model, voice: o.json.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName });
      const r = answer(model, calls.length);
      if (r !== "ok") throw new FakeProviderError("Text-to-speech service", "busy", `status ${r}`);
      return { json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { data: pcm } }] } }] }) };
    },
  }));
  const mod = await import("./gemini-tts");
  return { ...mod, calls };
}

describe("pcmToWav", () => {
  it("writes a valid 24 kHz mono 16-bit header", async () => {
    const { pcmToWav } = await load(() => "ok");
    const wav = pcmToWav(Buffer.alloc(100));
    expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
    expect(wav.toString("ascii", 8, 12)).toBe("WAVE");
    expect(wav.readUInt32LE(24)).toBe(24000);
    expect(wav.readUInt16LE(22)).toBe(1);
    expect(wav.readUInt16LE(34)).toBe(16);
    expect(wav.readUInt32LE(40)).toBe(100);
    expect(wav.length).toBe(144);
  });
});

describe("isTtsVoice", () => {
  it("accepts only the offered voices", async () => {
    const { isTtsVoice } = await load(() => "ok");
    expect(isTtsVoice("Kore")).toBe(true);
    expect(isTtsVoice("kore")).toBe(false);
    expect(isTtsVoice("../etc")).toBe(false);
    expect(isTtsVoice(undefined)).toBe(false);
  });
});

describe("geminiSpeak", () => {
  it("returns a WAV and serves the same text and voice from memory the second time", async () => {
    const { geminiSpeak, calls } = await load(() => "ok");
    const a = await geminiSpeak("ನಮಸ್ಕಾರ", "Kore");
    const b = await geminiSpeak("ನಮಸ್ಕಾರ", "Kore");
    expect(a.toString("ascii", 0, 4)).toBe("RIFF");
    expect(b).toBe(a);
    expect(calls).toHaveLength(1);
    await geminiSpeak("ನಮಸ್ಕಾರ", "Charon"); // another voice is a different clip
    expect(calls).toHaveLength(2);
  });

  it("asks only once for simultaneous identical requests", async () => {
    const { geminiSpeak, calls } = await load(() => "ok");
    await Promise.all([geminiSpeak("నమస్కారం", "Aoede"), geminiSpeak("నమస్కారం", "Aoede"), geminiSpeak("నమస్కారం", "Aoede")]);
    expect(calls).toHaveLength(1);
  });

  it("moves to the next model when one is rate limited, then skips the busy model for a while", async () => {
    const { geminiSpeak, calls } = await load((m) => (m === "main-tts" ? 429 : "ok"));
    await geminiSpeak("one", "Kore");
    expect(calls.map((c) => c.model)).toEqual(["main-tts", "gemini-3.8-flash-lite-tts"]);
    await geminiSpeak("two", "Kore");
    expect(calls.map((c) => c.model)).toEqual(["main-tts", "gemini-3.8-flash-lite-tts", "gemini-3.8-flash-lite-tts"]);
  });

  it("fails clearly when every model is busy", async () => {
    const { geminiSpeak } = await load(() => 429);
    await expect(geminiSpeak("three", "Kore")).rejects.toThrow();
  });

  it("does not retry a rejected request (bad request) on other models", async () => {
    const { geminiSpeak, calls } = await load(() => 400);
    await expect(geminiSpeak("four", "Kore")).rejects.toThrow();
    expect(calls).toHaveLength(1);
  });
});
