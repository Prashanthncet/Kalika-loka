// Browser journey through the real UI (installed Chrome): first visit (guest) -> onboarding -> lesson quiz -> pages -> admin.
// Usage: node scripts/ui-flow.mjs   (needs backend:3501 and frontend:3500 running)
import "dotenv/config";
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (backend/.env) before running this script.");
  process.exit(2);
}
import { chromium } from "playwright-core";

const FRONT = process.env.FRONT ?? "http://localhost:3500";
const ADMIN = FRONT; // same app, /admin routes
const browser = await chromium.launch({ channel: "chrome" });
let fails = 0;
const ok = (name, cond) => {
  if (!cond) fails++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
};

const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(FRONT + "/login");
ok("there is no student login page (404)", (await page.getByText(/could not be found|404/i).first().waitFor({ timeout: 8000 }).then(() => true, () => false)));
await page.goto(FRONT + "/dashboard");
await page.waitForURL("**/dashboard");
ok("first visit gets a guest session without any login", await page.getByText("Continue learning").waitFor({ timeout: 15000 }).then(() => true, () => false));
await page.goto(FRONT + "/onboarding");
await page.getByLabel("What should we call you?").fill("UI Flow");
await page.getByRole("button", { name: "Elementary" }).click();
await page.getByRole("button", { name: "Start learning" }).click();
await page.waitForURL("**/dashboard");
await page.getByText("Continue learning").waitFor();
ok("onboarding saves and lands on dashboard", true);

await page.goto(FRONT + "/learn/be-verbs");
await page.getByRole("button", { name: /Practise/ }).click();
const answers = ["am", "is", "are"];
let steps = 0;
while (steps++ < 12) {
  if (await page.getByText("Nice work!").isVisible().catch(() => false)) break;
  // the previous question's card fades out for ~250 ms, so only target enabled controls
  const mcq = page.locator('[aria-label="Choose an answer"] button:not([disabled])').first();
  const fill = page.locator('input:not([disabled])[type="text"]').first();
  await mcq.or(fill).waitFor({ timeout: 8000 });
  if (await mcq.isVisible().catch(() => false)) await mcq.click();
  else await fill.fill("are");
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
}
ok("quiz flow reaches the summary", await page.getByText("Nice work!").isVisible());

for (const [path, text] of [["/tutor", "Correct my sentence"], ["/translate", "Translate and teach me"], ["/speak", "Introduce yourself"], ["/pronounce", "Listen"], ["/write", "Get feedback"], ["/vocabulary", "Daily 5"], ["/progress", "This week"], ["/profile", "Privacy and data"]]) {
  await page.goto(FRONT + path);
  const seen = await page.getByText(text, { exact: false }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
  ok(`${path} renders`, seen);
}

// Provider-down behaviour is visible and retryable in the UI
await page.goto(FRONT + "/tutor");
await page.getByLabel("Message to tutor").fill("Yesterday I go to college");
await page.getByRole("button", { name: "Send" }).click();
const shown = await page.getByText(/is unavailable|You wrote|Corrected/).first().waitFor({ timeout: 20000 }).then(() => true, () => false);
ok("tutor shows a clear error or a correction (and page survives)", shown);

// Vocabulary: save a word from Daily 5
await page.goto(FRONT + "/vocabulary");
await page.getByRole("button", { name: "Save to my words" }).first().click();
await page.getByRole("tab", { name: /My words/ }).click();
ok("saved word appears in My words", await page.getByRole("button", { name: /^Delete / }).first().waitFor({ timeout: 8000 }).then(() => true, () => false));

// Guest identity persists across reloads and the account menu has no sign-out
await page.reload();
await page.getByRole("button", { name: "Account menu" }).click();
ok("name from onboarding is shown, no sign-out item", (await page.getByText("UI Flow").first().isVisible()) && (await page.getByRole("menuitem", { name: "Sign out" }).count()) === 0);
await page.keyboard.press("Escape");

// Admin journey
const actx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const ap = await actx.newPage();
await ap.goto(ADMIN + "/admin");
ok("admin root redirects to admin login when signed out", ap.url().endsWith("/admin/login"));
await ap.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
await ap.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await ap.getByRole("button", { name: "Sign in" }).click();
await ap.getByText("Feature switches").waitFor();
ok("admin sign in shows overview", true);
await ap.goto(ADMIN + "/admin/lessons");
await ap.getByRole("link", { name: "am, is, are" }).click();
await ap.getByText(/Questions \(\d+\)/).waitFor();
ok("admin lesson editor lists questions", true);
await ap.goto(ADMIN + "/admin/providers");
ok("admin providers page shows status", await ap.getByText("Ollama").first().waitFor({ timeout: 10000 }).then(() => true, () => false));

ok("no uncaught page errors", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 3));
await browser.close();
process.exit(fails ? 1 : 0);
