import { chromium } from "playwright-core";
const BASE = process.env.BASE ?? "http://localhost:4360";
const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--no-sandbox"],
});

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport: vp });
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.evaluate(() => (document.documentElement.style.scrollBehavior = "auto"));

  // Scroll all the way through the page so every whileInView gets its chance.
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 90));
    }
  });
  await page.waitForTimeout(1500);

  const bad = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      const op = parseFloat(getComputedStyle(el).opacity);
      const h = el.getBoundingClientRect().height;
      const maxRatio = Math.min(1, window.innerHeight / Math.max(h, 1));
      if (op < 0.99) {
        const sec = el.closest("section");
        out.push({
          section: sec?.id || "(none)",
          opacity: Number(op.toFixed(3)),
          heightPx: Math.round(h),
          maxPossibleIntersectionRatio: Number(maxRatio.toFixed(3)),
          text: (el.textContent || "").trim().slice(0, 48),
        });
      }
    });
    return out;
  });

  console.log(`\nviewport ${vp.width}x${vp.height}: ${bad.length} reveal block(s) still invisible`);
  for (const b of bad) console.log("  ", JSON.stringify(b));
  await page.close();
}
await browser.close();
