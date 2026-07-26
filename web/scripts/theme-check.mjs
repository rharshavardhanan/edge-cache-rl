import { chromium } from "playwright-core";
const BASE = process.env.BASE ?? "http://localhost:4361";
const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--no-sandbox"],
});
for (const scheme of ["light", "dark", "no-preference"]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: scheme });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return {
      bg: cs.getPropertyValue("--bg").trim(),
      ink: cs.getPropertyValue("--ink").trim(),
      colorScheme: cs.colorScheme,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      toggleButtons: document.querySelectorAll('button[aria-label*="theme" i]').length,
      dataTheme: document.documentElement.dataset.theme ?? "(unset)",
    };
  });
  console.log(`OS=${scheme.padEnd(14)} --bg=${r.bg} body=${r.bodyBg} color-scheme=${r.colorScheme} toggle=${r.toggleButtons} data-theme=${r.dataTheme} errors=${errs.length}`);
  await page.close();
}
await browser.close();
