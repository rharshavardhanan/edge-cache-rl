import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4316";
const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--no-sandbox"],
});

for (const motion of ["reduce", "no-preference"]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: motion,
  });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.evaluate(() => (document.documentElement.style.scrollBehavior = "auto"));
  await page.evaluate(() => window.scrollTo(0, 1000));
  await page.waitForTimeout(2500);

  const probe = await page.evaluate(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rule = document.querySelector("div.fixed.h-px");
    const bigStat = document.querySelector("#top ~ section span.tnum");
    const revealed = [...document.querySelectorAll("section")].map((s) => {
      const c = s.querySelector("[style*='opacity']");
      return c ? getComputedStyle(c).opacity : null;
    });
    return {
      mqReduce: mq,
      scrollRule: rule ? getComputedStyle(rule).display : "absent",
      bigStat: bigStat?.textContent,
      firstOpacities: revealed.filter(Boolean).slice(0, 3),
    };
  });
  console.log(motion.padEnd(14), JSON.stringify(probe), "errors:", errs.length);
  await page.close();
}
await browser.close();
