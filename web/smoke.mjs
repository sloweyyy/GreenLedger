import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.argv[2] || "http://localhost:5193");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const nav = async (name) => {
      if (width < 1051) await click("Menu");
      await click(name);
    };
    const check = async () =>
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
    await p.waitForSelector(".hero");
    await check();
    if (width < 1051) {
      await click("Wallet");
      await p.getByText("Available balance").waitFor();
      await click("Overview");
      await click("Menu");
      await p.keyboard.press("Escape");
      await p.getByRole("button", { name: "Menu", exact: true }).waitFor();
    }
    await p.locator(".credit").click();
    await p.getByText("Available balance").waitFor();
    await click("Overview");
    const chart = p.getByRole("slider");
    await chart.press("Home");
    assert.equal(await chart.getAttribute("aria-valuenow"), "1");
    await chart.press("ArrowRight");
    assert.equal(await chart.getAttribute("aria-valuenow"), "2");
    await p.getByLabel("Period", { exact: true }).selectOption("7");
    await p.getByLabel("Period", { exact: true }).selectOption("30");
    await p.getByLabel("Interval").selectOption("Weekly");
    await click("Log activity");
    await p.getByLabel("Amount (km)").fill("10");
    await p.locator("dialog .primary").click();
    await p.reload();
    await p.waitForSelector(".row");
    assert.match(await p.locator(".row").first().innerText(), /1.9 kg/);
    await p.locator(".slices button").first().click();
    await check();
    await click("Actions");
    assert.equal(await p.locator(".row").count(), 1);
    await click("Emissions");
    await p.getByPlaceholder("Search activities").fill("Cycling");
    await click("Clear filters");
    await p.getByPlaceholder("Search activities").fill("Cycling");
    assert.equal(await p.locator(".row").count(), 1);
    await nav("Calculator");
    await click("24 km");
    assert.match(await p.locator(".estimate").innerText(), /4.608/);
    await p.getByLabel("Activity type").selectOption("5");
    await p.getByLabel("Amount (km)").fill("5");
    await click("Save to activities");
    await nav("Wallet");
    assert.match(await p.locator(".big").innerText(), /28.9/);
    await click("Outgoing");
    assert.equal(await p.locator(".transaction").count(), 1);
    await click("Incoming");
    assert.equal(await p.locator(".transaction").count(), 3);
    await click("Transfer credits");
    await p.getByLabel("Recipient user ID").fill("sample");
    await p.getByLabel("Credits", { exact: true }).last().fill("1");
    await p.locator("dialog .primary").click();
    await check();
    await nav("Certificates");
    await click("Issue certificate");
    await p.getByLabel("Project name").fill("Sample woods");
    await p.locator("input[type=number]").fill("2");
    await p.locator("dialog .primary").click();
    await p.getByText("Sample woods", { exact: false }).first().click();
    await click("Close");
    await nav("Reports");
    for (const f of ["CSV", "JSON"]) {
      const [d] = await Promise.all([p.waitForEvent("download"), click(f)]);
      const content = await (await d.createReadStream()).toArray();
      const raw = Buffer.concat(content).toString();
      assert.equal(
        f === "CSV" ? raw.split("\n").length - 1 : JSON.parse(raw).length,
        33,
      );
    }
    await check();
    await nav("Settings");
    await p.getByLabel("30-day budget").fill("500");
    await click("Save changes");
    await nav("Overview");
    assert.match(await p.locator(".goal").innerText(), /500/);
    await nav("Settings");
    await click("Switch to personal workspace");
    await p.getByText("Local", { exact: true }).waitFor();
    assert.equal(await p.locator(".row").count(), 0);
    await click("Log activity");
    await p.getByLabel("Activity type").selectOption({ label: "Flight" });
    await p.getByLabel("One-way distance").fill("1000");
    await p.getByLabel("From (IATA)").fill("SGN");
    await p.getByLabel("To (IATA)").fill("HAN");
    await p.locator("dialog .primary").click();
    assert.match(await p.locator(".big").innerText(), /158/);
    await p.reload();
    await p.waitForSelector(".row");
    assert.equal(await p.locator(".row").count(), 1);
    await nav("Settings");
    await click("Switch to demo");
    await p.getByText("Demo", { exact: true }).waitFor();
    assert.equal(await p.locator(".row").count(), 5);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}
