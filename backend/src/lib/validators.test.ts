import { describe, expect, it } from "vitest";
import { loginSchema, profileSchema } from "./validators";

describe("validators", () => {
  it("admin login needs a username and a password", () => {
    expect(loginSchema.safeParse({ username: "", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ username: "kalika", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ username: "kalika", password: "KalikaLoka@143" }).success).toBe(true);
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
