import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { STARTER_PHRASES } from "@/lib/games/bank";
import { Phrase } from "@/lib/models/games";
import { logActivity } from "@/lib/services";

const add = z.object({
  text: z.string().trim().min(2).max(160),
  meaning: z.string().trim().max(300).default(""),
  kannada: z.string().trim().max(200).default(""),
  category: z.string().trim().toLowerCase().max(40).default("general"),
  example: z.string().trim().max(300).default(""),
});

const view = (p: { _id: unknown; text: string; meaning?: string; kannada?: string; category?: string; example?: string; createdAt?: Date }) => ({
  id: String(p._id),
  text: p.text,
  meaning: p.meaning ?? "",
  kannada: p.kannada ?? "",
  category: p.category ?? "general",
  example: p.example ?? "",
  createdAt: p.createdAt,
});

/** The learner's phrasebook plus starter suggestions they have not saved yet. */
export const GET = route({}, async ({ user }) => {
  const items = await Phrase.find({ userId: user._id }).sort({ createdAt: -1 }).limit(300).lean();
  const have = new Set(items.map((p) => p.text.toLowerCase()));
  return { items: items.map(view), suggestions: STARTER_PHRASES.filter((p) => !have.has(p.text.toLowerCase())) };
});

export const POST = route({}, async ({ req, user }) => {
  const b = add.parse(await req.json());
  try {
    const p = await Phrase.create({ ...b, userId: user._id });
    await logActivity(user._id, "vocabulary", "phrase");
    return new Response(JSON.stringify(view(p.toObject())), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, "exists", "Already in your phrasebook.");
    throw e;
  }
});
