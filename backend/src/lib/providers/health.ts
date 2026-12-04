import { env } from "../env";
import { aiServiceHealth } from "./aiservice";

export type ProviderStatus = { name: string; role: string; ok: boolean; detail: string };

async function probe(name: string, role: string, fn: () => Promise<string>): Promise<ProviderStatus> {
  try {
    return { name, role, ok: true, detail: await fn() };
  } catch (e) {
    return { name, role, ok: false, detail: e instanceof Error ? e.message : "unreachable" };
  }
}

export async function providerStatus(): Promise<ProviderStatus[]> {
  const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(4000), cache: "no-store" });
  return Promise.all([
    probe("Language model", env().LLM_PROVIDER === "ollama" ? `Tutor LLM (Ollama ${env().OLLAMA_MODEL})` : `Tutor LLM (${env().LLM_MODEL})`, async () => {
      if (env().LLM_PROVIDER === "ollama") {
        const r = await get(`${env().OLLAMA_URL}/api/tags`);
        const j = (await r.json()) as { models?: { name: string }[] };
        if (!j.models?.some((m) => m.name === env().OLLAMA_MODEL)) throw new Error(`Running, but model ${env().OLLAMA_MODEL} is not pulled`);
        return "Model available";
      }
      if (!env().LLM_API_KEY) throw new Error("LLM_API_KEY is not set in backend/.env");
      const r = await fetch(`${env().LLM_BASE_URL.replace(/\/$/, "")}/models`, { headers: { Authorization: `Bearer ${env().LLM_API_KEY}` }, signal: AbortSignal.timeout(6000), cache: "no-store" });
      if (!r.ok) throw new Error(r.status === 401 ? "API key rejected" : `HTTP ${r.status}`);
      return "API key accepted";
    }),
    probe("LanguageTool", "Grammar grounding (optional)", async () => {
      if (!env().LANGUAGETOOL_URL) return "Not configured: the language model checks grammar by itself";
      const r = await get(`${env().LANGUAGETOOL_URL}/v2/languages`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return "Running";
    }),
    probe("AI service", `Optional: IndicTrans2, faster-whisper, Kokoro (translation is ${env().TRANSLATION_PROVIDER})`, async () => {
      const h = await aiServiceHealth();
      return Object.entries(h)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
    }),
  ]);
}
