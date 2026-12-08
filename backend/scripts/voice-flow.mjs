// Browser check of the voice UI with Chrome's fake microphone: consent dialog, recording timer, upload error path,
// guided conversation error handling, and the admin lesson editor save.
// Usage: node scripts/voice-flow.mjs   (needs backend:3501 + frontend:3500; AI services may be down)
import "dotenv/config";
import { chromium } from "playwright-core";

if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (backend/.env) before running this script.");
  process.exit(2);
}
const FRONT = process.env.FRONT ?? "http://localhost:3500";
const ADMIN = FRONT;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
let fails = 0;
const ok = (name, cond) => {
  if (!cond) fails++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
};
const seen = (loc, t = 10000) => loc.first().waitFor({ timeout: t }).then(() => true, () => false);

const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, permissions: ["microphone"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(FRONT + "/onboarding");
await page.getByRole("button", { name: "Start learning" }).click();
await page.waitForURL("**/dashboard");

await page.goto(FRONT + "/speak");
await page.getByRole("button", { name: /^Beginner Introduce yourself/ }).click();
ok("session opens with the partner's first question", await seen(page.getByText(/tell me your name/)));

await page.getByRole("button", { name: "Record answer" }).click();
ok("consent dialog explains audio handling before recording", await seen(page.getByText(/immediately discarded/)));
await page.getByRole("button", { name: "Allow" }).click();
await page.getByRole("button", { name: "Record answer" }).click();
ok("recording state with timer and cancel", (await seen(page.getByText(/Recording 0:0\d/), 8000)) && (await page.getByRole("button", { name: "Cancel" }).isVisible()));
await page.waitForTimeout(1800);
await page.getByRole("button", { name: "Stop and send" }).click();
ok("speech service down -> switches to browser recognition (or says so)", await seen(page.getByText(/switched to your browser|Speech recognition is not running/), 15000));

// Cancel path (the fake microphone may not feed the browser recogniser, so only check we can leave recording)
await page.getByRole("button", { name: "Record answer" }).click();
await page.waitForTimeout(700);
if (await page.getByRole("button", { name: "Cancel" }).isVisible()) await page.getByRole("button", { name: "Cancel" }).click();
ok("cancel returns to idle without upload", await seen(page.getByRole("button", { name: "Record answer" }), 5000));

// Typed answer while the tutor LLM is down: error shown, text restored, nothing lost
const box = page.getByLabel(/Your answer/);
await box.fill("My name is Anu and I am from Mysuru.");
await page.getByRole("button", { name: "Send answer" }).click();
ok("tutor down -> visible error and the typed text is kept", (await seen(page.getByText(/is unavailable/), 20000)) && (await box.inputValue()).includes("Anu"));

// Pronunciation page: compare typed transcript (no services needed)
await page.goto(FRONT + "/pronounce");
await page.getByLabel(/What the recogniser heard/).fill("good evening everyone");
await page.getByRole("button", { name: "Compare" }).click();
ok("pronunciation compare shows words and the no-score limitation", (await seen(page.getByText(/does not measure accent/))) && (await seen(page.getByText(/not.*a pronunciation score/i))));

// Admin editor: save an existing lesson
const actx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const ap = await actx.newPage();
ap.on("pageerror", (e) => errors.push("admin: " + e.message));
await ap.goto(ADMIN + "/admin/login");
await ap.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
await ap.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await ap.getByRole("button", { name: "Sign in" }).click();
await ap.getByText("Feature switches").waitFor();
await ap.goto(ADMIN + "/admin/lessons");
await ap.getByRole("link", { name: "am, is, are" }).click();
await ap.getByText(/Questions \(\d+\)/).waitFor();
await ap.getByRole("button", { name: "Save lesson" }).click();
ok("admin lesson save succeeds", await seen(ap.getByText("Saved."), 8000));
await ap.getByRole("button", { name: "Add question" }).click();
await ap.getByLabel("Prompt").fill("Temp ___ question");
await ap.getByLabel("Option 1").fill("x");
await ap.getByLabel("Option 2").fill("y");
await ap.getByLabel(/Correct answer/).fill("zzz");
await ap.getByLabel(/Explanation shown/).fill("because");
await ap.getByRole("button", { name: "Save", exact: true }).click();
ok("invalid MCQ shows a validation error in the dialog", await seen(ap.getByText(/Invalid request|answer must be one of them|validation/i), 8000));

ok("no uncaught page errors", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 3));
await browser.close();
process.exit(fails ? 1 : 0);
