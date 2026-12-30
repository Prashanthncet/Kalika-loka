import mongoose, { InferSchemaType, Model } from "mongoose";

export const LEVELS = ["beginner", "elementary", "intermediate", "advanced"] as const;
export const GOALS = ["college", "interview", "placement", "daily_conversation", "presentations"] as const;
export const SUPPORT_LANGUAGES = ["kn", "te", "hi", "en"] as const; // language packs: add ta, ml later (see lib/languages.ts)

const userSchema = new mongoose.Schema(
  {
    email: { type: String, lowercase: true, trim: true }, // optional; students are anonymous guests
    username: { type: String, lowercase: true, trim: true }, // admins sign in with this
    passwordHash: { type: String, select: false },
    name: { type: String, default: "Learner", trim: true, maxlength: 80 },
    guest: { type: Boolean, default: false },
    role: { type: String, enum: ["student", "admin"], default: "student", index: true },
    supportLanguage: { type: String, enum: SUPPORT_LANGUAGES, default: "kn" },
    level: { type: String, enum: LEVELS, default: "beginner" },
    goal: { type: String, enum: GOALS, default: "college" },
    dailyTargetMinutes: { type: Number, min: 5, max: 120, default: 15 },
    onboardingComplete: { type: Boolean, default: false },
    audioConsent: { type: Boolean, default: false }, // explicit opt-in to retain audio (PRD §13)
  },
  { timestamps: true },
);

// Partial index: guests have no email at all, so only real strings are unique.
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
// Only admins have a username; keep it unique among the accounts that set one.
userSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: "string" } } });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) || mongoose.model<UserDoc>("User", userSchema);
