import { describe, expect, it, vi } from "vitest";

const base = { LLM_MODEL: "main", LLM_FALLBACK_MODEL: "lite", LLM_API_KEY: "k1", LLM_API_KEY_2: "k2" };
type Fn = (m: string, k: string) => Promise<string>;
type Err = new (provider: string, hint: string, cause?: unknown) => Error;

/** Loads llm.ts fresh with a fake env; `make` builds the call using the SAME ProviderError class llm.ts sees. */
async function run(env: Record<string, string>, make: (ProviderError: Err) => Fn) {
  vi.resetModules();
  vi.doMock("../env", () => ({ env: () => env }));
  const { ProviderError } = await import("./http");
  const { withFallback } = await import("./llm");
  return withFallback(make(ProviderError as unknown as Err));
}

describe("withFallback", () => {
  it("tries the second key before the fallback model, then the fallback model on both keys", async () => {
    const seen: string[] = [];
    const out = await run(base, (PE) => async (m, k) => {
      seen.push(`${m}/${k}`);
      if (seen.length < 4) throw new PE("Language model", "busy", new Error("status 429"));
      return "ok";
    });
    expect(out).toBe("ok");
    expect(seen).toEqual(["main/k1", "main/k2", "lite/k1", "lite/k2"]);
  });
  it("works with a single key and no second key", async () => {
    const seen: string[] = [];
    await run({ ...base, LLM_API_KEY_2: "" }, (PE) => async (m, k) => {
      seen.push(`${m}/${k}`);
      if (seen.length < 2) throw new PE("Language model", "busy", new Error("status 503"));
      return "ok";
    });
    expect(seen).toEqual(["main/k1", "lite/k1"]);
  });
  it("does not retry on a real error like a rejected key", async () => {
    const seen: string[] = [];
    await expect(
      run(base, (PE) => async (m, k) => {
        seen.push(`${m}/${k}`);
        throw new PE("Language model", "bad key", new Error("status 401"));
      }),
    ).rejects.toThrow();
    expect(seen).toHaveLength(1);
  });
});

describe("withFallback cooldown", () => {
  it("skips a pair that was just rate-limited on the next request", async () => {
    vi.resetModules();
    vi.doMock("../env", () => ({ env: () => base }));
    const { ProviderError } = await import("./http");
    const { withFallback } = await import("./llm");
    const seen: string[] = [];
    const fn = async (m: string, k: string) => {
      seen.push(`${m}/${k}`);
      if (k === "k1") throw new ProviderError("Language model", "busy", new Error("status 429"));
      return "ok";
    };
    await withFallback(fn);
    expect(seen).toEqual(["main/k1", "main/k2"]);
    seen.length = 0;
    await withFallback(fn);
    expect(seen).toEqual(["main/k2"]); // k1 pairs are cooling, so no wasted call
  });
});
