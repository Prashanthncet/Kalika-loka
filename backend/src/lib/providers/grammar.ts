import { env } from "../env";
import { providerFetch } from "./http";

export type GrammarMatch = { message: string; offset: number; length: number; replacements: string[]; rule: string; category: string };

/** Grammar adapter (self-hosted LanguageTool). Returns null when the engine is down so callers can degrade gracefully. */
export async function checkGrammar(text: string): Promise<GrammarMatch[] | null> {
  if (!env().LANGUAGETOOL_URL) return null; // not configured: the LLM does the correcting
  try {
    const res = await providerFetch(`${env().LANGUAGETOOL_URL}/v2/check`, {
      provider: "LanguageTool",
      task: "check",
      hint: "Run a self-hosted LanguageTool server (see docs/SETUP.md).",
      urlencoded: { text: text.slice(0, 5000), language: "en-US" },
      timeoutMs: 8000,
      retries: 0,
    });
    const data = (await res.json()) as {
      matches: { message: string; offset: number; length: number; replacements: { value: string }[]; rule: { id: string; category: { id: string } } }[];
    };
    return data.matches.map((m) => ({
      message: m.message,
      offset: m.offset,
      length: m.length,
      replacements: m.replacements.slice(0, 3).map((r) => r.value),
      rule: m.rule.id,
      category: m.rule.category.id,
    }));
  } catch {
    return null;
  }
}
