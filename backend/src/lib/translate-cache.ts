import { z } from "zod";
import { env } from "./env";
import { LANGS, nativeStyle, type NativeLang } from "./languages";
import { TranslationCache } from "./models/mission";
import { translateFromEnglish } from "./providers/aiservice";
import { chatJson } from "./providers/llm";

/** Unicode block of each language's own script. */
const OWN: Record<NativeLang, [number, number]> = { hi: [0x0900, 0x097f], te: [0x0c00, 0x0c7f], kn: [0x0c80, 0x0cff] };
/**
 * True when the text is written in the target script and contains no letters from any other Indian script
 * (the model sometimes mixes Tamil into Kannada, e.g. "நாளைக்கு ಸಿಗೋಣ").
 */
export function cleanScript(s: string, lang: NativeLang) {
  if ((s.match(LANGS[lang].script)?.length ?? 0) === 0) return false;
  const [lo, hi] = OWN[lang];
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x0900 && c <= 0x0dff && (c < lo || c > hi)) return false;
  }
  return true;
}
const inScript = cleanScript;

/** Bump when the translation style changes: older cached rows are then ignored and overwritten. */
export const CACHE_VERSION = 2;
/** A cached row is usable only if it is the current style version and (for English text) in the clean script. */
export function usableCacheRow(r: { text: string; translated: string; v?: number | null }, lang: NativeLang) {
  if ((r.v ?? 0) < CACHE_VERSION) return false;
  return cleanScript(r.translated, lang) || !/[a-z]{3,}/i.test(r.text);
}

/** Same batch requested twice at once (e.g. two parallel page loads) shares one model call. */
const inflight = new Map<string, Promise<string[]>>();

async function translateMissing(texts: string[], lang: NativeLang): Promise<string[]> {
  const L = LANGS[lang];
  if (env().TRANSLATION_PROVIDER === "indictrans2") {
    return Promise.all(texts.map((t) => translateFromEnglish(t, L.indic)));
  }
  const needsScript = (i: number) => /[a-z]{3,}/i.test(texts[i]);
  const ok = (t: string, i: number) => !needsScript(i) || inScript(t, lang);
  const ask = async (batch: string[], strict: boolean) =>
    (
      await chatJson(
        z.object({ translations: z.array(z.string().trim().max(1500)).length(batch.length) }),
        [
          {
            role: "system",
            content: `You translate English into natural, simple, everyday spoken ${L.name} (${L.name} script) for a rural college student. Keep the exact meaning; do not add or drop information.
${nativeStyle(lang)}${
              strict ? ` Use ONLY ${L.name} script letters. Never use Tamil, Telugu, Malayalam or Devanagari letters.` : ""
            }
You get a JSON array of English texts. Reply with JSON only: {"translations": ["...", ...]} with exactly ${batch.length} items, in the same order. No notes.`,
          },
          { role: "user", content: JSON.stringify(batch) },
        ],
        "translate:en-native-batch",
      )
    ).translations;
  // One call for everything; any item in a wrong or mixed script is asked again once, strictly. Still bad -> "" (not cached).
  const out = await ask(texts, false);
  const bad = out.map((t, i) => (ok(t, i) ? -1 : i)).filter((i) => i >= 0);
  if (bad.length) {
    const again = await ask(
      bad.map((i) => texts[i]),
      true,
    ).catch(() => bad.map(() => ""));
    bad.forEach((i, k) => (out[i] = ok(again[k] ?? "", i) ? again[k] : ""));
  }
  return out;
}

/**
 * English -> Kannada/Telugu/Hindi for many texts. Reads the shared cache first; all misses are translated together
 * (one model call, or IndicTrans2 per item) and stored. Throws if the provider fails (callers decide how to degrade).
 */
export async function translateCached(texts: string[], lang: NativeLang): Promise<string[]> {
  const keys = texts.map((t) => t.trim());
  const unique = [...new Set(keys.filter(Boolean))];
  const found = new Map<string, string>();
  if (unique.length) {
    const rows = await TranslationCache.find({ lang, text: { $in: unique } }, { text: 1, translated: 1, v: 1 }).lean();
    // A cached answer in a mixed script (stored before the strict check) counts as missing and is translated again.
    for (const r of rows) if (usableCacheRow(r, lang)) found.set(r.text, r.translated);
  }
  const missing = unique.filter((t) => !found.has(t));
  if (missing.length) {
    const flightKey = `${lang}\u0000${missing.join("\u0001")}`;
    let p = inflight.get(flightKey);
    if (!p) {
      p = translateMissing(missing, lang).finally(() => inflight.delete(flightKey));
      inflight.set(flightKey, p);
    }
    const translated = await p;
    missing.forEach((t, i) => found.set(t, translated[i]));
    const keep = missing.map((t, i) => ({ t, v: translated[i] })).filter((x) => x.v);
    if (keep.length) await TranslationCache.bulkWrite(
      keep.map(({ t, v }) => ({ updateOne: { filter: { lang, text: t }, update: { $set: { lang, text: t, translated: v, v: CACHE_VERSION } }, upsert: true } })),
      { ordered: false },
    ).catch((e) => console.error("[translate-cache] store failed:", e instanceof Error ? e.message : e));
  }
  return keys.map((k) => found.get(k) ?? "");
}
