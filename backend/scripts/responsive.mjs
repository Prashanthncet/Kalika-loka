// Responsive check using the locally installed Chrome (no browser download).
// Usage: node scripts/responsive.mjs [outDir]   (needs backend:3501 and frontend:3500 running)
// Asserts no horizontal overflow at 320/390/768/1024/1440/1920 and saves screenshots.
import "dotenv/config";
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (backend/.env) before running this script.");
  process.exit(2);
}
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const FRONT = process.env.FRONT ?? "http://localhost:3500";
const ADMIN = FRONT;
const out = process.argv[2] ?? "responsive-shots";
mkdirSync(out, { recursive: true });
const WIDTHS = [320, 390, 480, 768, 1024, 1440, 1920];

async function login(base, path, body) {
  const res = await fetch(base + "/api/v1" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const c = res.headers.getSetCookie().map((x) => x.split(";")[0]);
  return c.map((p) => ({ name: p.split("=")[0], value: p.slice(p.indexOf("=") + 1) }));
}

const sCookies = await login(FRONT, "/session/guest", {});
const sess = sCookies.map((c) => `${c.name}=${c.value}`).join("; ");
await fetch(FRONT + "/api/v1/me/profile", { method: "PATCH", headers: { "content-type": "application/json", cookie: sess }, body: JSON.stringify({ name: "Resp Student", supportLanguage: "kn", level: "beginner", goal: "college", dailyTargetMinutes: 15 }) });
const aCookies = await login(ADMIN, "/admin/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });

const studentPages = ["/dashboard", "/learn", "/learn/be-verbs", "/tutor", "/translate", "/speak", "/pronounce", "/write", "/vocabulary", "/progress", "/profile"];
const adminPages = ["/admin", "/admin/lessons", "/admin/scenarios", "/admin/users", "/admin/providers", "/admin/feedback"];

const browser = await chromium.launch({ channel: "chrome" });
let bad = 0;

async function run(label, base, cookies, pages) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, deviceScaleFactor: 1 });
    await ctx.addCookies(cookies.map((c) => ({ ...c, url: base })));
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(base + p, { waitUntil: "networkidle" });
      await page.waitForTimeout(250);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, title: document.title }));
      const ok = m.sw <= m.iw;
      if (!ok) bad++;
      console.log(`${ok ? "OK  " : "OVERFLOW"} ${label} ${String(w).padStart(4)}px ${p} (scrollWidth ${m.sw})`);
      const name = `${label}${p === "/" ? "-home" : p.replaceAll("/", "-")}-${w}.png`;
      if ([390, 768, 1440].includes(w)) await page.screenshot({ path: `${out}/${name}` });
    }
    await ctx.close();
  }
}

await run("student", FRONT, sCookies, studentPages);
await run("admin", ADMIN, aCookies, adminPages);
await browser.close();
console.log(bad ? `\n${bad} overflow problem(s)` : "\nNo horizontal overflow at any tested width");
process.exit(bad ? 1 : 0);
