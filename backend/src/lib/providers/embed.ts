import { env } from "../env";
import { ProviderError, providerFetch } from "./http";

/** Text embeddings for the document library. Local by default (Ollama nomic-embed-text, ~270 MB). */
export async function embed(texts: string[], task = "embed"): Promise<number[][]> {
  if (!texts.length) return [];
  const e = env();
  if (e.LLM_PROVIDER === "ollama") {
    const res = await providerFetch(`${e.OLLAMA_URL}/api/embed`, {
      provider: "Ollama",
      task,
      hint: `Pull the embedding model: ollama pull ${e.OLLAMA_EMBED_MODEL}`,
      json: { model: e.OLLAMA_EMBED_MODEL, input: texts, keep_alive: e.OLLAMA_KEEP_ALIVE },
      timeoutMs: 180_000,
      retries: 1,
    });
    const data = (await res.json()) as { embeddings?: number[][] };
    if (!data.embeddings?.length) throw new ProviderError("Ollama", "The embedding model returned nothing.");
    return data.embeddings;
  }
  if (!e.LLM_API_KEY) throw new ProviderError("Language model", "Set LLM_API_KEY in backend/.env.");
  const res = await providerFetch(`${e.LLM_BASE_URL.replace(/\/$/, "")}/embeddings`, {
    provider: "Language model",
    task,
    hint: "This provider may not offer embeddings; use LLM_PROVIDER=ollama for the library.",
    headers: { Authorization: `Bearer ${e.LLM_API_KEY}` },
    json: { model: e.LLM_EMBED_MODEL, input: texts },
    timeoutMs: 60_000,
  });
  const data = (await res.json()) as { data?: { embedding: number[] }[] };
  return (data.data ?? []).map((d) => d.embedding);
}

export function cosine(a: number[], b: number[]) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
