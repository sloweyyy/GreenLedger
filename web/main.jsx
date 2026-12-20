import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Activity,
  Calculator,
  Wallet,
  ChartNoAxesCombined,
  Award,
  Settings,
  CircleHelp,
  Plus,
  CalendarDays,
  ArrowRight,
  Menu,
  X,
  CarFront,
  Zap,
  ShoppingBasket,
  ShoppingBag,
  Flame,
  Bike,
  Footprints,
  Recycle,
  Plane,
  Leaf,
  Coins,
  Eye,
  EyeOff,
  Download,
  ArrowUpRight,
  ChevronRight,
  Search,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./style.css";
import {
  api,
  base,
  hosted,
  balance,
  loadAccount,
  categories,
  kinds,
  day,
  demo,
  sum,
} from "./ledger";
import { Select, Hero, Trend, Breakdown, fmt, date } from "./charts";

const pages = [
  ["Overview", LayoutDashboard, "Your carbon impact at a glance."],
  ["Activities", Activity, "Explore your emissions and climate actions."],
  ["Calculator", Calculator, "Estimate the footprint of an activity."],
  ["Wallet", Wallet, "Manage your carbon credits."],
  ["Certificates", Award, "Review your activity certificates."],
  ["Reports", ChartNoAxesCombined, "Summarize and export your activity data."],
];
const icons = [
  CarFront,
  Zap,
  ShoppingBasket,
  ShoppingBag,
  Flame,
  Bike,
  Footprints,
  Recycle,
  Plane,
];
const ranges = [
  [7, "Last 7 days"],
  [30, "Last 30 days"],
  [90, "Last 90 days"],
];
const brand = (
  <div className="brand">
    <img src="/leaf.svg" alt="" />
    GreenLedger
  </div>
);
function Dialog({ title, close, children }) {
  const ref = React.useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <div className="between">
          <h2>{title}</h2>
          <button className="plain" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  );
}
function Log({ save, busy, calculator = false }) {
  const [k, choose] = useState(0),
    [qty, input] = useState(""),
    [when, setDate] = useState(day());
  const [name, , unit, factor] = kinds[k];
  const flight = kinds[k][4] === "flight";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        const route = flight
          ? {
              departure_airport: fields.get("from").toUpperCase(),
              arrival_airport: fields.get("to").toUpperCase(),
            }
          : null;
        save({
          route,
          name: flight
            ? "Flight · " +
              route.departure_airport +
              " to " +
              route.arrival_airport
            : name,
          k,
          qty: +qty,
          kg: +(factor * qty).toFixed(4),
          date: when,
        });
      }}
    >
      <label>
        Activity type
        <select
          value={k}
          onChange={(e) => {
            choose(+e.target.value);
            input("");
          }}
        >
          {kinds.map(([title], i) => (
            <option key={i} value={i}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <label>
        {flight ? "One-way distance" : "Amount"} ({unit})
        <input
          required
          type="number"
          min={factor ? ".01" : "1"}
          max="1000000"
          step={factor ? ".01" : "1"}
          value={qty}
          placeholder="Enter amount"
          onChange={(e) => input(e.target.value)}
        />
      </label>
      {flight && (
        <div className="flex">
          <label>
            From (IATA)
            <input
              required
              name="from"
              pattern="[A-Za-z]{3}"
              placeholder="SGN"
            />
          </label>
          <label>
            To (IATA)
            <input required name="to" pattern="[A-Za-z]{3}" placeholder="HAN" />
          </label>
        </div>
      )}
      {!base && (
        <label>
          Date
          <input
            required
            type="date"
            value={when}
            max={day()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      )}
      <div className="estimate">
        {factor ? (
          <>
            Estimated emissions<h2>{fmt(qty * factor)} kg CO₂e</h2>
            <small>
              Illustrative factor · {factor} kg CO₂e per {unit}
              {base ? " · Server calculates final value" : ""}
            </small>
          </>
        ) : (
          <>
            Climate action
            <p>
              {base
                ? "Credits depend on verification."
                : fmt(qty * 0.1) + " simulated credits"}
              . No emissions deducted.
            </p>
          </>
        )}
      </div>
      <button disabled={busy} className="primary">
        <Plus />
        {calculator ? "Save to activities" : "Log activity"}
      </button>
    </form>
  );
}
function ActivityList({ rows, detail }) {
  return rows.length ? (
    <div>
      {rows.map((r) => {
        const Icon = icons[r.k] || Leaf;
        const category = kinds[r.k]?.[1] ?? 4;
        return (
          <button className="row" key={r.id} onClick={() => detail(r)}>
            <span className={"badge c" + category}>
              <Icon />
            </span>
            <strong>{r.name}</strong>
            <span className="category">{categories[category]}</span>
            <span>{r.date === day() ? "Today" : date(r.date)}</span>
            <strong>
              {!kinds[r.k]?.[3] ? "Eco action" : fmt(r.kg) + " kg CO₂e"}
            </strong>
            <ChevronRight size={16} />
          </button>
        );
      })}
    </div>
  ) : (
    <p>No activities match this view.</p>
  );
}
function download(rows, format) {
  if (format === "PDF") return window.print();
  const fields = ["Date", "Activity", "Category", "Amount", "Unit", "kg CO2e"];
  const entries = rows.map((r) => [
    r.date,
    r.name,
    categories[kinds[r.k]?.[1] ?? 4],
    r.qty ?? "",
    kinds[r.k]?.[2] || "",
    r.kg,
  ]);
  const csv = (v) =>
    '"' +
    String(v)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const content =
    format === "CSV"
      ? [fields, ...entries].map((row) => row.map(csv).join(",")).join("\n")
      : JSON.stringify(
          entries.map((row) =>
            Object.fromEntries(fields.map((f, i) => [f, row[i]])),
          ),
          null,
          2,
        );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], {
      type: format === "CSV" ? "text/csv" : "application/json",
    }),
  );
  a.download = "GreenLedger-" + day() + "." + format.toLowerCase();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function App() {
  const personal = !base && localStorage.getItem("gl-mode") === "personal";
  const storageKey = personal ? "gl-local-v1" : "gl-demo-v1";
  function switchMode() {
    localStorage.setItem("gl-mode", personal ? "demo" : "personal");
    location.reload();
  }
  const [showPassword, reveal] = useState(false);
  const [session, login] = useState(null),
    [register, signup] = useState(false);
  const [data, update] = useState(() =>
    base
      ? null
      : JSON.parse(localStorage.getItem(storageKey) || "null") ||
        (personal ? { rows: [], tx: [], certs: [] } : demo()),
  );
  const [page, setPage] = useState(0),
    [menu, toggle] = useState(false),
    [modal, show] = useState(""),
    [days, period] = useState(30),
    [query, search] = useState(""),
    [category, filter] = useState("All categories"),
    [selected, select] = useState(null),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [notice, notify] = useState("");
  const [prefs, configure] = useState(
    () =>
      JSON.parse(
        localStorage.getItem(personal ? "personal-prefs" : "gl-prefs") ||
          "null",
      ) || {
        name: personal ? "My workspace" : "Alex Morgan",
        goal: 400,
      },
  );
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => notify(""), 3300);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    if (!menu) return;
    const closeMenu = (event) => {
      if (event.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", closeMenu);
    return () => window.removeEventListener("keydown", closeMenu);
  }, [menu]);
  function open(m) {
    if (busy) return;
    toggle(false);
    fail("");
    show(m);
  }
  function go(i, c = "All categories") {
    setPage(i);
    toggle(false);
    filter(c);
    search("");
    fail("");
    window.scrollTo(0, 0);
  }
  async function run(task) {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      await task();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  const warning = error && <p role="alert">{error}</p>;
  if (base && !session)
    return (
      <div className="authpage">
        <div className="authbar between">
          {brand}
          <a href="?offline" className="glass flex">
            {localStorage.getItem("gl-mode") === "personal"
              ? "Local workspace"
              : "Explore demo"}{" "}
            <ArrowUpRight size={17} />
          </a>
        </div>
        <div className="login glass">
          <h1>{register ? "Create account" : "Welcome back"}</h1>
          <p>
            {register
              ? "Keep your carbon ledger in sync across devices."
              : "Sign in to track your carbon footprint."}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const body = Object.fromEntries(new FormData(e.target));
              run(async () => {
                const s = await api(
                  register ? "auth/register" : "auth/login",
                  null,
                  body,
                );
                if (!s.access_token) {
                  reveal(false);
                  signup(false);
                  notify("Account created. Sign in to continue.");
                  return;
                }
                update(await loadAccount(s.access_token));
                configure({
                  name: "",
                  goal:
                    Number(localStorage.getItem("gl-budget-" + s.user.id)) ||
                    400,
                });
                reveal(false);
                login(s);
              });
            }}
          >
            {register && (
              <>
                <label>
                  First name
                  <input required name="first_name" />
                </label>
                <label>
                  Last name
                  <input required name="last_name" />
                </label>
                <label>
                  Username
                  <input required minLength={3} name="username" />
                </label>
              </>
            )}
            <label>
              Email
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </label>
            <div className="password">
              <label htmlFor="password">Password</label>
              <div>
                <input
                  id="password"
                  name="password"
                  placeholder={
                    register ? "At least 8 characters" : "Enter your password"
                  }
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={register ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="plain"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => reveal(!showPassword)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
            {warning}
            {notice}
            <button className="primary" disabled={busy}>
              {busy ? "Connecting…" : register ? "Register" : "Sign in"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="switch flex">
            {register ? "Already have an account?" : "New to GreenLedger?"}
            <button
              className="link"
              disabled={busy}
              onClick={() => {
                fail("");
                reveal(false);
                signup(!register);
              }}
            >
              {register ? "Back to sign in" : "Create account"}
            </button>
          </div>
        </div>
      </div>
    );
  const name = base
    ? session.user.first_name + " " + session.user.last_name
    : prefs.name;
  const credits = data.available ?? +balance(data).toFixed(6);
  const rows = data.rows.filter(
    (r) => r.date >= day(days - 1) && r.date <= day(),
  );
  const total = sum(rows),
    prev = sum(
      data.rows.filter(
        (r) => r.date >= day(days * 2 - 1) && r.date < day(days - 1),
      ),
    );
  const goal = (prefs.goal * days) / 30;
  const [title, , sub] = pages[page];
  const detail = (r) => {
    select(r);
    open("Activity details");
  };
  function persist(next) {
    localStorage.setItem(storageKey, JSON.stringify(next));
    update(next);
  }
  function commit(path, body, next, message) {
    run(async () => {
      if (base) {
        await api(path, session.access_token, body);
        try {
          update(await loadAccount(session.access_token));
        } catch {
          login(null);
          show("");
          fail("Saved. Sign in again to refresh your data.");
          return;
        }
      } else persist(next);
      show("");
      notify(message);
      if (page === 2) go(1);
    });
  }
  const user_id = session?.user.id;
  function save(r) {
    const action = !kinds[r.k][3];
    const [, , unit, , activity_type, convert] = kinds[r.k];
    commit(
      action ? "tracker/activities" : "calculator/calculate",
      action
        ? {
            user_id,
            activity_type,
            description: r.name,
            quantity: r.qty,
            distance: unit === "km" ? r.qty : 0,
            unit,
            source: "manual",
          }
        : {
            user_id,
            activities: [{ activity_type, data: convert(r.qty, r.route) }],
          },
      {
        ...data,
        rows: [{ ...r, id: crypto.randomUUID() }, ...data.rows].sort((a, b) =>
          b.date.localeCompare(a.date),
        ),
        tx: action
          ? [{ date: r.date, name: r.name, amount: r.qty * 0.1 }, ...data.tx]
          : data.tx,
      },
      r.date < day(days - 1)
        ? "Saved outside the selected period"
        : "Activity saved",
    );
  }
  const issue = modal === "Issue certificate";
  const list = rows.filter(
    (r) =>
      (category === "All categories" ||
        category === categories[kinds[r.k]?.[1] ?? 4]) &&
      r.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="topbar between">
        {brand}
        {menu && (
          <button
            className="shade"
            autoFocus
            aria-label="Close menu"
            onClick={() => toggle(false)}
          />
        )}
        <nav aria-label="Main" className={menu ? "visible glass" : "glass"}>
          {pages.map(([label, Icon], i) => (
            <button
              key={label}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon />
              {label}
            </button>
          ))}
          <button className="mobile" onClick={() => open("Help")}>
            <CircleHelp />
            Help center
          </button>
          <button className="mobile" onClick={() => open("Settings")}>
            <Settings />
            Settings
          </button>
        </nav>
        <div className="tools flex">
          <button
            className="plain desktop"
            aria-label="Help center"
            title="Help center"
            onClick={() => open("Help")}
          >
            <CircleHelp />
          </button>
          <button
            className="plain desktop"
            aria-label="Settings"
            title="Settings"
            onClick={() => open("Settings")}
          >
            <Settings />
          </button>
          <button
            className="profile glass"
            aria-label={name + " account"}
            title={name}
            onClick={() => open("Settings")}
          >
            {name
              .trim()
              .split(/\s+/)
              .map((w) => w[0])
              .slice(0, 2)
              .join("")}
          </button>
        </div>
      </div>
      {!menu && (
        <div
          className="dock glass mobile"
          role="navigation"
          aria-label="Quick access"
        >
          {pages.slice(0, 4).map(([label, Icon], i) => (
            <button
              key={label}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon />
              {label}
            </button>
          ))}
          <button
            aria-label="Menu"
            aria-current={page >= 4 ? "page" : undefined}
            onClick={() => toggle(true)}
          >
            <Menu />
            More
          </button>
        </div>
      )}
      <main>
        <header className="between">
          <div>
            <h1>
              {title}
              {!base && (
                <span className="demo">{personal ? "Local" : "Demo"}</span>
              )}
            </h1>
            {page !== 0 && <p>{sub}</p>}
          </div>
          <div className="flex controls">
            {[0, 1, 5].includes(page) && (
              <Select
                label="Period"
                value={days}
                set={(v) => period(+v)}
                items={ranges}
              >
                <CalendarDays size={17} />
              </Select>
            )}
            {page < 2 && (
              <button className="primary" onClick={() => open("Log activity")}>
                <Plus />
                Log activity
              </button>
            )}
            {page === 3 && (
              <button
                className="primary"
                onClick={() => open("Transfer credits")}
              >
                <ArrowUpRight />
                Transfer credits
              </button>
            )}
            {page === 4 && (
              <button
                className="primary"
                onClick={() => open("Issue certificate")}
              >
                <Plus />
                Issue certificate
              </button>
            )}
          </div>
        </header>
        {!modal && warning}
        {page === 0 && (
          <>
            <div className="summary">
              <Hero {...{ total, prev, days, goal, open }} />
              <button className="credit glass" onClick={() => go(3)}>
                <Coins size={18} />
                {fmt(credits)} credits <ArrowUpRight size={16} />
              </button>
            </div>
            <div className="charts">
              <Trend key={days} rows={data.rows} days={days} />
              <Breakdown rows={rows} filter={(c) => go(1, c)} />
            </div>
            <section className="card">
              <div className="between">
                <h2>Recent activities</h2>
                <button className="link" onClick={() => go(1)}>
                  View all <ArrowRight size={16} />
                </button>
              </div>
              <ActivityList rows={rows.slice(0, 5)} detail={detail} />
            </section>
          </>
        )}
        {page === 1 && (
          <section className="card">
            <div className="between filters">
              <label className="flex">
                <Search />
                <input
                  placeholder="Search activities"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <Select
                label="Category"
                items={["All categories", ...categories].map((c) => [c, c])}
                value={category}
                set={filter}
              />
            </div>
            <ActivityList rows={list} detail={detail} />
          </section>
        )}
        {page === 2 && (
          <section className="card narrow">
            <h2>Footprint calculator</h2>
            <Log calculator {...{ save, busy }} />
          </section>
        )}
        {page === 3 && (
          <>
            <section className="hero">
              <div className="flex">
                <Coins />
                Available balance
              </div>
              <div className="big">
                {fmt(credits)} <span>credits</span>
              </div>
              <p>
                {base
                  ? "Internal activity credits · No monetary value"
                  : "Simulated credits · No monetary value"}
              </p>
            </section>
            <section className="card">
              <h2>Transactions</h2>
              {!data.tx.length && <p>No transactions yet.</p>}
              {[...data.tx]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((t, i) => (
                  <div className="between line" key={i}>
                    <div>
                      {t.name}
                      <small>{t.date}</small>
                    </div>
                    <strong>
                      {t.amount > 0 ? "+" : ""}
                      {fmt(t.amount)} credits
                    </strong>
                  </div>
                ))}
            </section>
          </>
        )}
        {page === 4 && (
          <section className="card">
            <h2>{base ? "Activity certificates" : "Sample certificates"}</h2>
            {base && (
              <p>
                Internal rewards only. These records do not certify carbon
                offsets.
              </p>
            )}
            {!data.certs.length && <p>No certificates yet.</p>}
            {data.certs.map((c) => (
              <button
                className="between line"
                key={c.id}
                onClick={() => {
                  select(c);
                  open("Certificate details");
                }}
              >
                <div>
                  {c.name}
                  <small>
                    {c.id} · {c.date}
                  </small>
                </div>
                {c.status}
                <ChevronRight />
              </button>
            ))}
          </section>
        )}
        {page === 5 && (
          <section className="card">
            <h2>Carbon footprint report</h2>
            <p>
              {day(days - 1)} – {day()} · {rows.length} activities ·{" "}
              {fmt(total)} kg CO₂e {!base && (personal ? "· Local" : "· Demo")}
            </p>
            <div className="flex exports">
              {["CSV", "JSON", "PDF"].map((f) => (
                <button key={f} onClick={() => download(rows, f)}>
                  <Download />
                  {f === "PDF" ? "Print / PDF" : f}
                </button>
              ))}
            </div>
            <ActivityList rows={rows} detail={detail} />
          </section>
        )}
        {page === 5 && base && (
          <section className="card">
            <div className="between">
              <h2>Server reports</h2>
              <button
                disabled={busy}
                onClick={() =>
                  commit(
                    "reporting/",
                    {
                      user_id,
                      type: "footprint",
                      format: "pdf",
                      title: "Carbon footprint",
                      start_date: new Date(
                        day(days - 1) + "T00:00",
                      ).toISOString(),
                      end_date: new Date().toISOString(),
                    },
                    null,
                    "Report requested",
                  )
                }
              >
                Request PDF
              </button>
            </div>
            {data.reports.map((r) => (
              <div key={r.id} className="line between">
                {r.title || r.type}
                {hosted && r.status === "completed" ? (
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        const file = await api(
                          "reporting/" + r.id + "/download",
                          session.access_token,
                        );
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(file);
                        a.download = "GreenLedger-" + r.id + ".pdf";
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                      })
                    }
                  >
                    <Download />
                    Download
                  </button>
                ) : (
                  <span>{r.status}</span>
                )}
              </div>
            ))}
          </section>
        )}
      </main>
      {modal && (
        <Dialog title={modal} close={() => open("")}>
          {modal === "Log activity" && <Log {...{ save, busy }} />}
          {modal === "Activity details" && (
            <>
              <h3>{selected.name}</h3>
              <p>
                {selected.date} · {selected.qty} {kinds[selected.k]?.[2]}
              </p>
              <h2>{fmt(selected.kg)} kg CO₂e</h2>
            </>
          )}
          {modal === "Certificate details" && (
            <>
              <h3>{selected.name}</h3>
              <p>
                {selected.id} · {selected.status}
              </p>
              <p>
                {selected.amount} credits · {selected.date}
              </p>
              {!base && (
                <p>Sample only. This record does not verify a carbon offset.</p>
              )}
            </>
          )}
          {(issue || modal === "Transfer credits") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.target),
                  target = f.get("target").trim(),
                  amount = +f.get("amount");
                if (!target || amount > +credits.toFixed(6))
                  return fail("Check the name and available credits.");
                const entry = {
                  name: issue ? target : "Transfer to " + target,
                  date: day(),
                  amount: -amount,
                };
                commit(
                  issue ? "certificates/" : "wallet/transfer",
                  issue
                    ? {
                        user_id,
                        type: "reduction",
                        vintage_year: new Date().getFullYear(),
                        project_name: target,
                        carbon_offset: amount,
                        credits_used: amount,
                      }
                    : {
                        from_user_id: user_id,
                        to_user_id: target,
                        amount,
                        description: "Credit transfer",
                      },
                  {
                    ...data,
                    tx: [entry, ...data.tx],
                    certs: issue
                      ? [
                          {
                            ...entry,
                            id: "GL-DEMO-" + crypto.randomUUID().slice(0, 8),
                            status: "Active",
                            amount,
                          },
                          ...data.certs,
                        ]
                      : data.certs,
                  },
                  issue ? "Certificate recorded" : "Transfer recorded",
                );
              }}
            >
              <p>
                {fmt(credits)} credits available.{" "}
                {base
                  ? "Internal points only. No verified offsets."
                  : "Simulation only. No real credits or offsets."}
              </p>
              <label>
                {issue ? "Project name" : "Recipient user ID"}
                <input
                  name="target"
                  readOnly={hosted && issue}
                  defaultValue={
                    hosted && issue ? "GreenLedger activity rewards" : ""
                  }
                  required
                  maxLength={90}
                />
              </label>
              <label>
                Credits
                <input
                  name="amount"
                  type="number"
                  step=".1"
                  min=".1"
                  max={+credits.toFixed(6)}
                  required
                />
              </label>
              <button disabled={busy || credits <= 0} className="primary">
                {modal}
              </button>
            </form>
          )}
          {modal === "Settings" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.target),
                  next = {
                    name: f.get("name")?.trim() || name,
                    goal: +f.get("goal"),
                  };
                if (base)
                  localStorage.setItem(
                    "gl-budget-" + user_id,
                    String(next.goal),
                  );
                else
                  localStorage.setItem(
                    personal ? "personal-prefs" : "gl-prefs",
                    JSON.stringify(next),
                  );
                configure(next);
                open("");
                notify("Settings saved");
              }}
            >
              {!base && (
                <label>
                  Display name
                  <input
                    required
                    name="name"
                    maxLength={30}
                    defaultValue={name}
                  />
                </label>
              )}
              <label>
                30-day budget (kg CO₂e)
                <input
                  type="number"
                  name="goal"
                  min="1"
                  max="1000000"
                  required
                  defaultValue={prefs.goal}
                />
              </label>
              <small>
                Budget saved on this device. Other periods use the same daily
                allowance.
              </small>
              <button className="primary">Save changes</button>
              {base && (
                <label>
                  Your user ID
                  <input
                    readOnly
                    value={user_id}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
              )}
              {base ? (
                <button
                  type="button"
                  onClick={() => {
                    api("auth/logout", null, {
                      refresh_token: session.refresh_token,
                    }).catch(() => {});
                    login(null);
                    update(null);
                    signup(false);
                    open("");
                    go(0);
                  }}
                >
                  Sign out
                </button>
              ) : (
                <>
                  {import.meta.env.VITE_GATEWAY && (
                    <a href="/" className="offline">
                      Sign in to your online account
                    </a>
                  )}
                  <button type="button" onClick={switchMode}>
                    {personal
                      ? "Switch to demo"
                      : "Switch to personal workspace"}
                  </button>
                  <small>
                    Each workspace keeps separate records in this browser.
                    Credits and certificates are simulated in both.
                  </small>
                  {!personal && (
                    <button type="button" onClick={() => open("Reset demo")}>
                      Reset demo data
                    </button>
                  )}
                </>
              )}
            </form>
          )}
          {modal === "Reset demo" && (
            <>
              <p>
                Replace all local activity, wallet and certificate records with
                sample data?
              </p>
              <button
                className="primary"
                onClick={() => {
                  persist(demo());
                  open("");
                  go(0);
                }}
              >
                Restore sample records
              </button>
            </>
          )}
          {modal === "Help" && (
            <>
              <h3>How your footprint works</h3>
              <p>
                We total emissions in kilograms of carbon dioxide equivalent (kg
                CO₂e) for the selected days, including today. The dashed line
                shows the preceding period.
              </p>
              <p>
                Log travel, energy or purchases to add emissions. Cycling,
                walking and recycling count as climate actions. Credits do not
                reduce your footprint.
              </p>
              {!base && (
                <p>
                  The demo workspace uses sample records and illustrative
                  estimates. Your changes stay in this browser. Wallet transfers
                  and certificates are simulated. Reset the demo in Settings.
                </p>
              )}
            </>
          )}
          {warning}
        </Dialog>
      )}
      {notice && <div role="status">{notice}</div>}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
