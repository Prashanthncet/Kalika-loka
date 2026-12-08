import { describe, expect, it } from "vitest";
import { HttpError } from "../api";
import { withHeartbeat } from "./stream";

const events = async (res: Response) => (await res.text()).trim().split("\n").map((l) => JSON.parse(l) as { t: string; v?: string; code?: string });

describe("withHeartbeat", () => {
  it("pings while the slow part is silent, then pipes the inner stream", async () => {
    const res = withHeartbeat(async () => {
      await new Promise((ok) => setTimeout(ok, 2600));
      return new Response('{"t":"delta","v":"hi"}\n{"t":"done","data":{"text":"hi"}}\n');
    }, 1000);
    const ev = await events(res);
    expect(ev[0].t).toBe("ping");
    expect(ev.filter((e) => e.t === "ping").length).toBeGreaterThanOrEqual(2);
    expect(ev.slice(-2).map((e) => e.t)).toEqual(["delta", "done"]);
  });

  it("turns errors from the slow part into an error event", async () => {
    const ev = await events(withHeartbeat(async () => { throw new HttpError(409, "not_ready", "Not ready."); }));
    expect(ev.at(-1)).toMatchObject({ t: "error", code: "not_ready" });
  });
});
