// Responsive check using the locally installed Chrome (no browser download).
// Usage: node scripts/responsive.mjs [outDir]   (needs backend:3501 and frontend:3500 running)
// Asserts no horizontal overflow at the project width list (.claude/skills/responsive-device-check) and saves screenshots.
// ONLY=student skips the admin pages; WIDTHS=316,390 overrides the widths.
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
const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : [316, 360, 390, 412, 440, 533, 744, 820, 890, 1024, 1114, 1280, 1366, 1512, 1920, 2560];

async function login(base, path, body) {
  const res = await fetch(base + "/api/v1" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const c = res.headers.getSetCookie().map((x) => x.split(";")[0]);
  return c.map((p) => ({ name: p.split("=")[0], value: p.slice(p.indexOf("=") + 1) }));
}

const sCookies = await login(FRONT, "/session/guest", {});
const sess = sCookies.map((c) => `${c.name}=${c.value}`).join("; ");
await fetch(FRONT + "/api/v1/me/profile", { method: "PATCH", headers: { "content-type": "application/json", cookie: sess }, body: JSON.stringify({ name: "Resp Student", supportLanguage: "kn", level: "beginner", goal: "college", dailyTargetMinutes: 15 }) });
const aCookies = await login(ADMIN, "/admin/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });

const studentPages = ["/dashboard", "/mission", "/learn", "/learn/be-verbs", "/tutor", "/translate", "/interview", "/talk", "/speak", "/pronounce", "/write", "/vocabulary", "/progress", "/profile"];
if (process.env.SESSION) {
  // The active speaking session (voice panel, tutor cards). Creates one practice session per visit.
  const sc = (await (await fetch(FRONT + "/api/v1/speaking/scenarios", { headers: { cookie: sess } })).json()).scenarios.find((x) => x.category !== "interview");
  studentPages.push(`/speak?scenario=${sc.id}`);
}
const adminPages = ["/admin", "/admin/lessons", "/admin/scenarios", "/admin/users", "/admin/providers", "/admin/feedback"];

const SCHEME = process.env.SCHEME ?? "light"; // light | dark
const PAGES = process.env.PAGES ? process.env.PAGES.split(",") : null;
const browser = await chromium.launch({ channel: "chrome" });
let bad = 0;

async function run(label, base, cookies, pages) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, deviceScaleFactor: 1, colorScheme: SCHEME });
    await ctx.addCookies(cookies.map((c) => ({ ...c, url: base })));
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(e.message));
    page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
    for (const p of PAGES ? pages.filter((x) => PAGES.includes(x)) : pages) {
      for (let t = 0; ; t++) {
        try {
          await page.goto(base + p, { waitUntil: "networkidle", timeout: 60000 });
          break;
        } catch (e) {
          if (t >= 2) throw e; // a loaded dev server can be slow: retry before failing
        }
      }
      await page.waitForTimeout(250);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, title: document.title }));
      const ok = m.sw <= m.iw;
      if (!ok) bad++;
      // Touch targets: interactive elements under 44px on tablets and phones.
      const small = w <= 1024 ? await page.evaluate(() => [...document.querySelectorAll("a[href],button,[role=button],[role=radio],[role=tab],input:not([type=hidden]),select,textarea")].filter((e) => !e.closest("nextjs-portal,[aria-hidden=true]")).map((e) => ({ e, r: (e.closest(".MuiInputBase-root, .MuiSlider-root, label.MuiFormControlLabel-root") ?? e).getBoundingClientRect() })).filter(({ r }) => r.width > 0 && r.height > 0 && (r.height < 43.5 || r.width < 43.5)).map(({ e, r }) => `${e.tagName.toLowerCase()}[${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24)}] ${Math.round(r.width)}x${Math.round(r.height)}`)) : [];
      if (small.length) { bad++; console.log(`SMALLTARGET ${label} ${w}px ${p}: ${[...new Set(small)].slice(0, 6).join(" | ")}`); }
      if (errs.length) { bad++; console.log(`CONSOLE ${label} ${w}px ${p}: ${errs.splice(0).slice(0, 2).join(" | ")}`); }
      console.log(`${ok ? "OK  " : "OVERFLOW"} ${label} ${String(w).padStart(4)}px ${p} (scrollWidth ${m.sw})`);
      const name = `${label}-${SCHEME}${(p === "/" ? "-home" : p.replaceAll("/", "-")).replace(/[^\w-]+/g, "_")}-${w}.png`;
      if ([316, 390, 820, 1280].includes(w)) await page.screenshot({ path: `${out}/${name}` });
    }
    await ctx.close();
  }
}

if (process.env.ONLY !== "admin") await run("student", FRONT, sCookies, studentPages);
if (process.env.ONLY !== "student") await run("admin", ADMIN, aCookies, adminPages);
await browser.close();
console.log(bad ? `\n${bad} overflow problem(s)` : "\nNo horizontal overflow at any tested width");
process.exit(bad ? 1 : 0);
