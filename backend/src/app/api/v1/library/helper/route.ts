import { z } from "zod";
import { HELPER_ACTIONS, helperMessages } from "@/lib/ai/library";
import { limitOrThrow, route } from "@/lib/api";
import { withHeartbeat } from "@/lib/library/stream";
import { streamText } from "@/lib/providers/stream";
import { requireFlag } from "@/lib/services";

const body = z.object({ action: z.enum(HELPER_ACTIONS), passage: z.string().trim().min(2).max(1500) });

/** Immersive reading helper for a selected passage: explain / simplify / Kannada meaning / quiz me. Short outputs. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("library");
  limitOrThrow(`lib-help:${user._id}`, 20, 60_000);
  const b = body.parse(await req.json());
  return withHeartbeat(async () => streamText(helperMessages(b.action, b.passage), `library:helper:${b.action}`, undefined, {
    maxTokens: b.action === "simplify" ? 320 : 240,
    temperature: 0.3,
  }));
});
