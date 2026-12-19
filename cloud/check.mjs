import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const url = (process.argv[2] || "http://127.0.0.1:5194") + "/api/v1/";
async function request(path, s, body, status) {
  const res = await fetch(url + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(s ? { Authorization: "Bearer " + s.access_token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.headers.get("content-type")?.includes("pdf")
    ? Buffer.from(await res.arrayBuffer())
    : await res.json().catch(() => null);
  console.log(path, res.status);
  if (status ? res.status !== status : !res.ok)
    throw Error(path + " " + res.status + " " + data?.error);
  return data;
}
const profile = () => {
  const username = "gltest" + randomBytes(6).toString("hex");
  return {
    first_name: "Integration",
    last_name: "Test",
    username,
    email: username + "@example.invalid",
    password: randomBytes(20).toString("hex"),
  };
};
await request("health");
await request("wallet/balance", null, null, 401);
const user = profile();
const first = await request("auth/register", null, user);
const b = await request("auth/register", null, profile());
const a = await request("auth/login", null, {
  email: user.email,
  password: user.password,
});
const user_id = a.user.id;
assert.equal(user_id, first.user.id);
const balance = async (s) =>
  Number((await request("wallet/balance", s)).available_credits);
assert.equal(await balance(a), 0);
// UCI Individual Household Electric Power Consumption, 17 Dec 2006.
// Sum of 1,440 one-minute mean kW readings divided by 60, rounded to 0.01 kWh.
const activities = [
  ["vehicle_travel", { vehicle_type: "car_gasoline", distance_km: 12 }],
  ["electricity_usage", { kwh_usage: 56.51 }],
  ["purchase", { category: "food", price_usd: 14 }],
  ["purchase", { category: "clothing", price_usd: 30 }],
  ["heating", { fuel_type: "natural_gas", consumption: 5 }],
  [
    "flight",
    {
      flight_class: "economy",
      departure_airport: "SGN",
      arrival_airport: "HAN",
      distance_km: 1160,
    },
  ],
];
for (const [activity_type, data] of activities)
  await request("calculator/calculate", a, {
    user_id,
    activities: [{ activity_type, data }],
  });
const history = await request("calculator/calculations", a);
assert.equal(history.total, 6);
assert.ok(
  history.calculations.some(
    (c) => Math.abs(c.total_co2_kg - 56.51 * 0.45) < 0.00001,
  ),
);
console.log(history.calculations.map((x) => x.total_co2_kg));
assert.equal((await request("calculator/calculations", b)).total, 0);
await request("tracker/activities", a, {
  user_id,
  activity_type: "biking",
  quantity: 10,
  distance: 10,
  unit: "km",
  description: "Integration test ride",
  source: "manual",
});
assert.equal((await request("tracker/activities", a)).total, 1);
assert.equal(await balance(a), 5);
await request("wallet/transfer", a, {
  from_user_id: user_id,
  to_user_id: b.user.id,
  amount: 2,
  description: "Test transfer",
});
assert.equal(await balance(b), 2);
assert.equal(await balance(a), 3);
await request("certificates", a, { credits_used: 4 }, 409);
await request("certificates", a, { credits_used: 1 });
assert.equal(await balance(a), 2);
assert.equal((await request("wallet/transactions", a)).total, 3);
const issued = await request("certificates", a);
assert.equal(issued.total, 1);
assert.equal(issued.certificates[0].type, "activity");
assert.equal(Number(issued.certificates[0].carbon_offset), 0);
assert.equal((await request("certificates", b)).total, 0);
await request("reports", a, {
  user_id,
  type: "footprint",
  format: "pdf",
  start_date: new Date(Date.now() - 86400000).toISOString(),
  end_date: new Date().toISOString(),
});
const r = (await request("reports", a)).reports[0];
assert.equal(r.status, "completed");
const file = await request("reports/" + r.id + "/download", a);
assert.equal(file.subarray(0, 5).toString(), "%PDF-");
if (process.env.CHECK_PDF) {
  const { execFileSync } = await import("node:child_process");
  const contents = execFileSync("pdftotext", ["-", "-"], {
    input: file,
    encoding: "utf8",
  });
  assert.match(contents, /Total CO2 Emissions: 242.95 kg/);
  assert.match(contents, /electricity_usage: 25.43 kg/);
  console.log("PDF totals match the measurements");
}
await request("reports/" + r.id + "/download", b, null, 404);
// Two simultaneous awards must both survive, without a lost balance update.
await Promise.all(
  ["walking", "recycling"].map((kind, i) =>
    request("tracker/activities", a, {
      user_id,
      activity_type: kind,
      quantity: 10,
      distance: i ? 0 : 10,
      unit: i ? "kg" : "km",
      description: "Test " + kind,
      source: "manual",
    }),
  ),
);
assert.equal(await balance(a), 6);
assert.equal((await request("tracker/activities", a)).total, 3);
assert.equal((await request("tracker/activities", b)).total, 0);
assert.equal((await request("reports", b)).total, 0);
await request(
  "wallet/transfer",
  a,
  {
    from_user_id: user_id,
    to_user_id: user_id,
    amount: 1,
    description: "Invalid self-transfer",
  },
  400,
);
assert.equal(await balance(a), 6);
await Promise.all(
  [a, b, first].map((s) =>
    request("auth/logout", null, { refresh_token: s.refresh_token }),
  ),
);
console.log("All six services passed", file.length, "PDF bytes");
