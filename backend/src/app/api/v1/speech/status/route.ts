import { route } from "@/lib/api";
import { aiServiceHealth } from "@/lib/providers/aiservice";

/** Is the optional speech service (faster-whisper) running? Lets the recorder pick the browser recogniser up front. */
export const GET = route({}, async () => {
  try {
    await aiServiceHealth();
    return { server: true };
  } catch {
    return { server: false };
  }
});
