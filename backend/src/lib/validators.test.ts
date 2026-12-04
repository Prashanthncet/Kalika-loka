import { describe, expect, it } from "vitest";
import { loginSchema, profileSchema } from "./validators";

describe("validators", () => {
  it("rejects invalid admin login email", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
  it("validates profile enums and daily target range", () => {
    const ok = { supportLanguage: "kn", level: "beginner", goal: "college", dailyTargetMinutes: 15 };
    expect(profileSchema.safeParse(ok).success).toBe(true);
    expect(profileSchema.safeParse({ ...ok, name: "Anu" }).success).toBe(true);
    expect(profileSchema.safeParse({ ...ok, name: " " }).success).toBe(false);
    expect(profileSchema.safeParse({ ...ok, level: "native" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...ok, dailyTargetMinutes: 500 }).success).toBe(false);
  });
});
