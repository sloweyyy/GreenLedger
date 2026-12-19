export const categories = ["Transport", "Energy", "Food", "Shopping", "Other"];
export const palette = ["#137453", "#73b987", "#efbc61", "#829ce1", "#c0abdc"];
export const kinds = [
  [
    "Car travel",
    0,
    "km",
    0.192,
    "vehicle_travel",
    (distance_km) => ({ vehicle_type: "car_gasoline", distance_km }),
  ],
  [
    "Electricity",
    1,
    "kWh",
    0.42,
    "electricity_usage",
    (kwh_usage) => ({ kwh_usage }),
  ],
  [
    "Groceries",
    2,
    "USD",
    0.35,
    "purchase",
    (price_usd) => ({ price_usd, category: "food" }),
  ],
  [
    "Shopping",
    3,
    "USD",
    0.22,
    "purchase",
    (price_usd) => ({ price_usd, category: "clothing" }),
  ],
  [
    "Heating",
    4,
    "m³",
    2.02,
    "heating",
    (consumption) => ({ fuel_type: "natural_gas", consumption }),
  ],
  ["Cycling", 0, "km", 0, "biking"],
  ["Walking", 0, "km", 0, "walking"],
  ["Recycling", 4, "kg", 0, "recycling"],
  [
    "Flight",
    0,
    "km",
    0.158,
    "flight",
    (distance_km, route) => ({
      distance_km,
      ...route,
      flight_class: "economy",
      is_round_trip: false,
    }),
  ],
];
export function day(offset = 0, date = new Date()) {
  let d = new Date(date);
  d.setDate(d.getDate() - offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const sum = (rows) => rows.reduce((s, r) => s + r.kg, 0);
export const balance = (data) => data.tx.reduce((s, r) => s + r.amount, 0);
export function demo() {
  const values = [
    10, 8, 12, 13, 7, 6, 9, 13, 17, 12, 10, 6, 8, 9, 13, 11, 8, 5, 8, 12, 15,
    11, 9, 7, 10, 14, 12, 6, 7, 10,
  ];
  const rows = Array.from({ length: 180 }, (_, i) => {
    const k = [0, 1, 2, 0, 3, 1, 0, 2, 4, 0, 1, 0, 3, 2, 1][i % 15];
    const kg =
      values[(179 - i) % 30] * (i < 30 ? 0.93 : 1.06) + Math.sin(i * 7) * 1.2;
    return {
      id: "sample-" + i,
      k,
      name: kinds[k][0],
      qty: +(kg / kinds[k][3]).toFixed(1),
      kg: +kg.toFixed(2),
      date: day(i),
    };
  });
  rows.splice(1, 0, {
    id: "bike",
    k: 5,
    name: "Cycling to work",
    date: day(1),
    qty: 8,
    kg: 0,
  });
  return {
    rows,
    tx: [
      { name: "Cycling to work", amount: 0.8, date: day(1) },
      { name: "Forest restoration", amount: -5, date: day(7) },
      { name: "Opening balance", date: day(45), amount: 32.6 },
    ],
    certs: [
      {
        id: "GL-DEMO-001",
        name: "Forest restoration",
        date: day(7),
        amount: 5,
        status: "Active",
      },
    ],
  };
}
export const base = new URLSearchParams(location.search).has("offline")
  ? undefined
  : import.meta.env?.VITE_GATEWAY;
export const hosted = base === "hosted";
if (hosted)
  [0.21, 0.45, 0.5, 0.8, 2, 0, 0, 0, 0.15].forEach(
    (factor, i) => (kinds[i][3] = factor),
  );
export async function api(path, token, body) {
  const service = path.split("/")[0];
  const route =
    service === "reporting" ? path.replace("reporting", "reports") : path;
  const url =
    hosted || base === "local"
      ? "/api/v1/" + (hosted ? route.replace(/\/(?=\?|$)/, "") : route)
      : base + "/api/v1/" + service + "/" + route;
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (res.ok && res.headers.get("Content-Type")?.includes("application/pdf"))
    return res.blob();
  const result = await res.json().catch(() => {
    throw Error("Server unavailable (" + res.status + ")");
  });
  if (!res.ok) throw Error(result.error || "Request failed");
  return result;
}
export async function loadAccount(token) {
  async function list(path, key) {
    let items = [];
    for (;;) {
      const r = await api(path + "?limit=50&offset=" + items.length, token);
      const page = r[key] || [];
      items.push(...page);
      if (!page.length || items.length >= r.total) return items;
    }
  }
  const [calc, activities, wallet, transactions, certs, reports] =
    await Promise.all([
      list("calculator/calculations", "calculations"),
      list("tracker/activities", "activities"),
      api("wallet/balance", token),
      list("wallet/transactions", "transactions"),
      list("certificates/", "certificates"),
      list("reporting/", "reports"),
    ]);
  const rows = calc.flatMap((c) =>
    (c.activities?.length ? c.activities : [{ co2_kg: c.total_co2_kg }]).map(
      (a, i) => {
        let details = {};
        try {
          details = JSON.parse(a.activity_data || "{}");
        } catch {}
        const k =
          a.activity_type === "purchase" &&
          JSON.stringify(a.activity_data).includes("clothing")
            ? 3
            : kinds.findIndex((x) => x[4] === a.activity_type);
        return {
          id: c.id + "-" + i,
          stamp: c.created_at,
          qty:
            details.distance_km ??
            details.kwh_usage ??
            details.price_usd ??
            details.consumption,

          k: k < 0 ? 4 : k,
          name:
            kinds[k]?.[0] ||
            a.activity_type?.replaceAll("_", " ") ||
            "Calculation",
          date: day(0, c.created_at),
          kg: Number(a.co2_kg),
        };
      },
    ),
  );
  for (const a of activities)
    rows.push({
      id: a.id,
      stamp: a.created_at,
      k: kinds.findIndex((x) => x[4] === a.activity_type),
      name: a.description,
      date: day(0, a.created_at),
      qty: a.quantity || a.distance,
      kg: 0,
    });
  return {
    reports,
    rows: rows.sort((a, b) => b.stamp.localeCompare(a.stamp)),
    available: Number(wallet.available_credits),
    tx: transactions.map((t) => ({
      name: t.description,
      date: day(0, t.created_at),
      amount:
        Math.abs(+t.amount) *
        (["credit_spent", "penalty", "transfer_out"].includes(t.type) ? -1 : 1),
    })),
    certs: certs.map((c) => ({
      id: c.certificate_number,
      name: c.project_name,
      date: day(0, c.created_at),
      amount: +c.credits_used,
      status: c.status,
    })),
  };
}
