import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:4313";
const OUT = process.env.OUT ?? "/tmp/ecrl-shots";
const THEME = process.env.THEME ?? "dark";
const WIDTH = Number(process.env.WIDTH ?? 1440);
const HEIGHT = Number(process.env.HEIGHT ?? 900);

mkdirSync(OUT, { recursive: true });

const TARGETS = process.env.TARGETS
  ? process.env.TARGETS.split(",")
  : ["#top", "#video", "#problem", "#method", "#experiment", "#results", "#limits", "#uses", "#refs"];

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  args: ["--enable-gpu", "--use-gl=angle", "--use-angle=swiftshader", "--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1,
});

const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

await page.goto(BASE, { waitUntil: "networkidle" });
await page.evaluate((t) => {
  document.documentElement.dataset.theme = t;
  document.documentElement.style.scrollBehavior = "auto";
}, THEME);
await page.waitForTimeout(2500);

for (const sel of TARGETS) {
  const el = page.locator(sel).first();
  if ((await el.count()) === 0) {
    console.log("missing", sel);
    continue;
  }
  const name = sel.replace(/[^a-z0-9]/gi, "") || "root";
  const height = await page.evaluate(
    (s) => document.querySelector(s).getBoundingClientRect().height,
    sel,
  );
  const chunks = Math.min(3, Math.max(1, Math.ceil(height / HEIGHT)));

  for (let c = 0; c < chunks; c++) {
    await page.evaluate(
      ([s, i, h]) => {
        const top = document.querySelector(s).getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + i * h, behavior: "instant" });
      },
      [sel, c, HEIGHT],
    );
    await page.waitForTimeout(800);
    await page.screenshot({
      path: `${OUT}/${THEME}-${WIDTH}-${name}${chunks > 1 ? `-${c + 1}` : ""}.png`,
    });
  }
  console.log("shot", sel, Math.round(height), `${chunks} chunk(s)`);
}

console.log("console errors:", errors.length);
for (const e of errors.slice(0, 10)) console.log("  ", e);

await browser.close();
