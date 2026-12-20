import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
p.on("pageerror", console.error);
await p.goto(process.argv[2] || "http://localhost:5193");
await p.waitForSelector(".hero", { timeout: 6000 });
await p.evaluate(() => document.fonts.ready);
for (const width of [1440, 1100, 390, 320]) {
  await p.setViewportSize({ width, height: 960 });
  console.log(width, await p.evaluate(() => document.body.scrollWidth));
  await p.screenshot({ path: "/tmp/ui" + width + ".png" });
}
await b.close();
