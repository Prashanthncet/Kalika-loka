import { route } from "@/lib/api";
import { toAnkiCsv, type CardSource } from "@/lib/games/anki";
import { Vocab } from "@/lib/models/content";
import { Phrase } from "@/lib/models/games";

/** Export to Anki: CSV (front,back,tags) with a UTF-8 BOM. `?deck=words|phrases|all` (default all). */
export const GET = route({}, async ({ user, url }) => {
  const deck = url.searchParams.get("deck") ?? "all";
  const cards: CardSource[] = [];
  if (deck === "words" || deck === "all") {
    const words = await Vocab.find({ userId: user._id }).sort({ createdAt: 1 }).limit(2000).lean();
    for (const w of words) cards.push({ front: w.word, meaning: w.meaning ?? "", kannada: w.kannada ?? "", example: w.example ?? "", tags: ["akshara_loka", "word"] });
  }
  if (deck === "phrases" || deck === "all") {
    const phrases = await Phrase.find({ userId: user._id }).sort({ createdAt: 1 }).limit(2000).lean();
    for (const p of phrases) cards.push({ front: p.text, meaning: p.meaning, kannada: p.kannada, example: p.example, tags: ["akshara_loka", "phrase", p.category] });
  }
  const name = `akshara-loka-${deck === "all" ? "flashcards" : deck}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(toAnkiCsv(cards), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
});
