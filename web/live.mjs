import { chromium } from "playwright";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const origin = process.argv[2] || "http://localhost:5195";
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
const profile = () => {
  const username = "webtest" + randomBytes(6).toString("hex");
  return {
    email: username + "@example.invalid",
    username,
    password: randomBytes(16).toString("hex"),
    first_name: "Web",
    last_name: "Test",
  };
};
const recipient = profile(),
  owner = profile();
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) {
      console.log(new URL(r.url()).pathname, r.status());
      failures.push(r.status());
    }
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const label = (name) => p.getByLabel(name, { exact: true });
  async function login(user, register = true) {
    await p.goto(origin);
    if (register) await click("Create account");
    for (const [name, value] of Object.entries(user))
      if (register || ["email", "password"].includes(name))
        await p.locator("input[name=" + name + "]").fill(value);
    await click(register ? "Register" : "Sign in");
    await p.waitForSelector(".hero");
  }
  async function logout() {
    await click("Settings");
    const id = await label("Your user ID").inputValue();
    const res = p.waitForResponse((r) => r.url().includes("auth/logout"));
    await click("Sign out");
    await res;
    return id;
  }
  await login(recipient);
  const id = await logout();
  await login(owner);
  await click("Calculator");
  await p.getByLabel("Activity type").selectOption("1");
  await label("Amount (kWh)").fill("56.51");
  assert.match(await p.locator(".estimate").innerText(), /25.4295/);
  await click("Save to activities");
  await p.waitForSelector(".row");
  assert.match(await p.locator(".row").first().innerText(), /25.4 kg/);
  await click("Log activity");
  await p.getByLabel("Activity type").selectOption("5");
  await label("Amount (km)").fill("10");
  await p.locator("dialog .primary").click();
  await p.locator("dialog").waitFor({ state: "detached" });
  await click("Wallet");
  assert.match(await p.locator(".big").innerText(), /^5 /);
  await click("Transfer credits");
  await label("Recipient user ID").fill(id);
  await p.locator("dialog input[type=number]").fill("2");
  await p.locator("dialog .primary").click();
  await p.locator("dialog").waitFor({ state: "detached" });
  assert.match(await p.locator(".big").innerText(), /^3 /);
  await click("Certificates");
  await click("Issue certificate");
  await p.locator("dialog input[type=number]").fill("1");
  await p.locator("dialog .primary").click();
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.getByText("issued", { exact: false }).first().waitFor();
  await click("Reports");
  await click("Request PDF");
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    click("Download"),
  ]);
  const bytes = Buffer.concat(await (await d.createReadStream()).toArray());
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
  await logout();
  await p.setViewportSize({ width: 390, height: 844 });
  await login(owner, false);
  await p.waitForSelector(".row");
  assert.equal(await p.locator(".row").count(), 2);
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Menu");
  await click("Wallet");
  assert.match(await p.locator(".big").innerText(), /^2 /);
  await login(recipient, false);
  await click("Menu");
  await click("Wallet");
  assert.match(await p.locator(".big").innerText(), /^2 /);
  assert.deepEqual(failures, []);
  console.log(
    "Live browser passed registration, calculator, tracker, transfer, certificate, PDF, mobile returning users",
    bytes.length,
  );
} finally {
  await browser.close();
}
