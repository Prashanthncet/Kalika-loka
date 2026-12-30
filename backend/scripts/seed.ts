import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Lesson, PronTarget, Question, Scenario, Word } from "../src/lib/models/content";
import { User } from "../src/lib/models/user";
import { communicationLessons, communicationScenarios } from "../seed-data/communication";
import { indiaScenarios, scenarioExtras } from "../seed-data/india";
import { lessons as baseLessons, pronTargets, scenarios as baseScenarios, words } from "../seed-data/lessons";

const lessons = [...baseLessons, ...communicationLessons];
const scenarios = [...baseScenarios, ...communicationScenarios, ...indiaScenarios];

/** Idempotent: upserts admin + starter content by slug/word. Lessons already edited by admins keep their questions. */
export async function seedAll() {
  for (const l of lessons) {
    const { questions, ...fields } = l;
    const doc = await Lesson.findOneAndUpdate({ slug: l.slug }, { $setOnInsert: fields }, { upsert: true, returnDocument: "after" });
    if ((await Question.countDocuments({ lessonId: doc._id })) === 0) await Question.insertMany(questions.map((q) => ({ ...q, lessonId: doc._id })));
  }
  for (const s of scenarios) await Scenario.updateOne({ slug: s.slug }, { $setOnInsert: s }, { upsert: true });
  // Older scenarios gain category/goal/phrases; only empty fields are filled, so admin edits are kept.
  for (const [slug, x] of Object.entries(scenarioExtras)) {
    await Scenario.updateOne({ slug, $or: [{ goal: { $exists: false } }, { goal: "" }] }, { $set: { goal: x.goal, category: x.category } });
    await Scenario.updateOne({ slug, $or: [{ phrases: { $exists: false } }, { phrases: { $size: 0 } }] }, { $set: { phrases: x.phrases } });
  }
  for (const w of words) await Word.updateOne({ word: w.word }, { $setOnInsert: w }, { upsert: true });
  for (const p of pronTargets) await PronTarget.updateOne({ text: p.text }, { $setOnInsert: p }, { upsert: true });
}

async function main() {
  const { MONGODB_URI, ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
  if (!MONGODB_URI) throw new Error("Set MONGODB_URI");
  await mongoose.connect(MONGODB_URI);
  await seedAll();
  if (ADMIN_USERNAME && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
    const username = ADMIN_USERNAME.trim().toLowerCase();
    await User.updateOne(
      { username },
      { $set: { passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: "admin", onboardingComplete: true }, $setOnInsert: { name: ADMIN_USERNAME.trim() } },
      { upsert: true },
    );
    console.log(`Admin ready: ${username}`);
  } else console.log("ADMIN_USERNAME/ADMIN_PASSWORD not set: skipped admin creation");
  console.log(`Seeded ${lessons.length} lessons, ${scenarios.length} scenarios, ${words.length} words, ${pronTargets.length} pronunciation targets`);
  await mongoose.disconnect();
}

if (process.argv[1]?.includes("seed")) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
