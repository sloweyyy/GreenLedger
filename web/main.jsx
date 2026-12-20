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
  ArrowDownLeft,
  SlidersHorizontal,
  Check,
  FileText,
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
  palette,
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
  ["Wallet", Wallet, "Track rewards, transfers and spending."],
  ["Certificates", Award, "Use activity credits to create a personal record."],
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
const amountText = (n) =>
  Number(n.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 });
const hostedFactors = [0.21, 0.45, 0.5, 0.8, 2, 0, 0, 0, 0.15];
const presets = [
  [5, 10, 24],
  [10, 50, 100],
  [20, 50, 100],
  [25, 50, 100],
  [1, 5, 10],
  [5, 12, 20],
  [1, 3, 5],
  [1, 5, 10],
  [300, 1000, 2000],
];
function Log({ save, busy, calculator = false, budget }) {
  const [k, choose] = useState(0),
    [qty, input] = useState(""),
    [when, setDate] = useState(day());
  const [name, , unit, localFactor] = kinds[k];
  const factor = hosted ? hostedFactors[k] : localFactor;
  const reward = hosted ? { 5: 0.5, 6: 0.3, 7: 0.1 }[k] : 0.1;
  const result = Math.max(0, +qty) * (factor || reward);
  const Icon = icons[k];
  function setKind(i) {
    choose(i);
    input("");
  }
  const flight = kinds[k][4] === "flight";
  return (
    <form
      className={calculator ? "calculator" : "quicklog"}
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
      <div className={calculator ? "card entry" : "entry"}>
        {calculator && (
          <>
            <h2>Activity details</h2>
            <div className="picker" role="group" aria-label="Quick selection">
              {kinds.map(([label], i) => {
                const Glyph = icons[i];
                return (
                  <button
                    type="button"
                    key={label}
                    aria-pressed={k === i}
                    onClick={() => setKind(i)}
                  >
                    <Glyph />
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}
        <label>
          Activity type
          <select value={k} onChange={(e) => setKind(+e.target.value)}>
            {kinds.map(([title], i) => (
              <option key={i} value={i}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label className="quantity">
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
        <div className="preset flex">
          {presets[k].map((val) => (
            <button
              key={val}
              type="button"
              aria-pressed={qty === String(val)}
              onClick={() => input(String(val))}
            >
              {val} {unit}
            </button>
          ))}
        </div>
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
              <input
                required
                name="to"
                pattern="[A-Za-z]{3}"
                placeholder="HAN"
              />
            </label>
          </div>
        )}
        {!base && (
          <label className="when">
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
      </div>
      <div className={calculator ? "result card" : "result"}>
        <div className="estimate" aria-live="polite">
          <div className="flex">
            <span className="badge glass">
              <Icon />
            </span>
            {factor ? "Estimated emissions" : "Estimated reward"}
          </div>
          <h2>
            {amountText(result)} <span>{factor ? "kg CO₂e" : "credits"}</span>
          </h2>
          <small>
            {factor
              ? (hosted ? "Default" : "Illustrative") +
                " factor · " +
                factor +
                " kg CO₂e per " +
                unit
              : reward +
                " " +
                (base ? "" : "simulated ") +
                "credits per " +
                unit}
          </small>
        </div>
        {calculator && (
          <div className="math">
            <div className="between">
              <span>{name}</span>
              <strong>
                {qty || 0} {unit}
              </strong>
            </div>
            {factor ? (
              <>
                <div className="between">
                  <span>Share of 30-day budget</span>
                  <strong>{fmt((100 * result) / budget)}%</strong>
                </div>
                <progress
                  aria-label="Share of 30-day budget"
                  value={Math.min(result, budget)}
                  max={budget}
                />
              </>
            ) : (
              <p>
                Activity credits go to your wallet. They leave your emissions
                total unchanged.
              </p>
            )}
            <small>
              {base
                ? "The server confirms the final amount when you save."
                : "Saved in this browser only."}
            </small>
          </div>
        )}
        <button disabled={busy} className="primary">
          <Plus />
          {busy
            ? "Saving…"
            : calculator
              ? "Save to activities"
              : "Log activity"}
        </button>
      </div>
    </form>
  );
}
function Segments({ items, value, set, label }) {
  return (
    <div className="segments flex" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          key={item}
          aria-pressed={item === value}
          onClick={() => set(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
function Empty({ Icon, title, children }) {
  return (
    <div className="empty">
      <span className="badge">
        <Icon />
      </span>
      <h3>{title}</h3>
      {children}
    </div>
  );
}
function ActivityList({ rows, detail, empty }) {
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
    empty || (
      <Empty Icon={Activity} title="No activities yet">
        <p>Log a trip, a purchase or a climate action to get started.</p>
      </Empty>
    )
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
function Report({ rows, days, goal, total }) {
  return (
    <section className="card report">
      <div>
        <div className="flex">
          <FileText />
          Carbon footprint report
        </div>
        <h2>
          {fmt(total)} <span>kg CO₂e</span>
        </h2>
        <p>
          {date(day(days - 1))} – {date(day())} · {rows.length} activities
        </p>
        <div className="flex exports">
          {["CSV", "JSON", "PDF"].map((f) => (
            <button key={f} onClick={() => download(rows, f)}>
              <Download />
              {f === "PDF" ? "Print / PDF" : f}
            </button>
          ))}
        </div>
      </div>
      <div className="shares">
        <h2>Emissions by category</h2>
        {categories.map((category, i) => {
          const amount = sum(rows.filter((r) => (kinds[r.k]?.[1] ?? 4) === i));
          return (
            <div key={category}>
              <span>{category}</span>
              <div>
                <i
                  style={{
                    width: (total ? (amount / total) * 100 : 0) + "%",
                    backgroundColor: palette[i],
                  }}
                />
              </div>
              <strong>{fmt(amount)} kg</strong>
            </div>
          );
        })}
        <p>
          {fmt(Math.abs(goal - total))} kg{" "}
          {total > goal ? "over budget" : "left in your budget"}
        </p>
      </div>
    </section>
  );
}
function Emblem() {
  return (
    <svg viewBox="0 0 160 160" className="emblem" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <ellipse
          key={i}
          cx="80"
          cy="80"
          rx="46"
          ry="76"
          fill="none"
          stroke="currentColor"
          strokeWidth=".65"
          transform={`rotate(${i * 5} 80 80)`}
        />
      ))}
      <image href="/leaf.svg" x="53" y="53" width="54" height="54" />
    </svg>
  );
}
function Certificate({ item }) {
  return (
    <div className="paper">
      <div className="between">
        <span>GreenLedger</span>
        <span className="stamp">
          <Check size={14} />
          {item.status}
        </span>
      </div>
      <Emblem />
      <small>{base ? "Activity certificate" : "Sample certificate"}</small>
      <h3>{item.name}</h3>
      <p>
        {amountText(item.amount)} credits · {item.date}
      </p>
      <small>{item.id}</small>
    </div>
  );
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
    [scope, setScope] = useState("All"),
    [direction, setDirection] = useState("All"),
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
    setScope("All");
    setDirection("All");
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
                <div className="names">
                  <label>
                    First name
                    <input required name="first_name" />
                  </label>
                  <label>
                    Last name
                    <input required name="last_name" />
                  </label>
                </div>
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
  const transactions = data.tx
    .filter(
      (t) =>
        direction === "All" ||
        (direction === "Incoming" ? t.amount > 0 : t.amount < 0),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const issue = modal === "Issue certificate";
  const list = rows.filter(
    (r) =>
      (category === "All categories" ||
        category === categories[kinds[r.k]?.[1] ?? 4]) &&
      (scope === "All" || (scope === "Emissions" ? r.kg > 0 : !r.kg)) &&
      r.name.toLowerCase().includes(query.trim().toLowerCase()),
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
            {page !== 0 && <p className={page === 2 ? "desktop" : ""}>{sub}</p>}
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
              <Segments
                label="Filter activities"
                items={["All", "Emissions", "Actions"]}
                value={scope}
                set={setScope}
              />
              <label className="flex find">
                <Search />
                <input
                  aria-label="Search activities"
                  type="search"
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
            <div className="between count">
              <strong>
                {list.length} {list.length === 1 ? "activity" : "activities"}
              </strong>
              <span>{fmt(sum(list))} kg CO₂e</span>
            </div>
            <ActivityList
              rows={list}
              detail={detail}
              empty={
                <Empty Icon={Search} title="No matching activities">
                  {query || scope !== "All" || category !== "All categories" ? (
                    <button onClick={() => go(1)}>Clear filters</button>
                  ) : (
                    <p>Log an activity or choose another date range.</p>
                  )}
                </Empty>
              }
            />
          </section>
        )}
        {page === 2 && (
          <Log calculator budget={prefs.goal} {...{ save, busy }} />
        )}
        {page === 3 && (
          <>
            <section className="hero wallet">
              <div className="flex">
                <Coins />
                Available balance
              </div>
              <div className="big">
                {amountText(credits)} <span>credits</span>
              </div>
              <p>
                {base
                  ? "Internal activity credits · No monetary value"
                  : "Simulated credits · No monetary value"}
              </p>
            </section>
            <section className="card">
              <div className="between filters">
                <h2>Transactions</h2>
                <Segments
                  label="Filter transactions"
                  items={["All", "Incoming", "Outgoing"]}
                  value={direction}
                  set={setDirection}
                />
              </div>
              {!transactions.length && (
                <Empty Icon={Wallet} title="No transactions here">
                  <p>Log a walk or bike ride to earn credits.</p>
                </Empty>
              )}
              {transactions.map((t, i) => (
                <div className="line transaction" key={i}>
                  <span className="badge">
                    {t.amount > 0 ? <ArrowDownLeft /> : <ArrowUpRight />}
                  </span>
                  <div>
                    {t.name}
                    <small>{t.date}</small>
                  </div>
                  <strong className={t.amount > 0 ? "positive" : ""}>
                    {t.amount > 0 ? "+" : ""}
                    {amountText(t.amount)} credits
                  </strong>
                </div>
              ))}
            </section>
          </>
        )}
        {page === 4 && (
          <>
            <section className="card between certificate-intro">
              <div>
                <h2>{amountText(credits)} credits available</h2>
                <p>
                  {base
                    ? "These records recognize activity rewards."
                    : "This workspace uses simulated credits."}{" "}
                  Certificates have no cash value and do not offset emissions.
                </p>
              </div>
              <button onClick={() => go(3)}>
                View wallet <ArrowUpRight size={16} />
              </button>
            </section>
            {!data.certs.length && (
              <div className="card">
                <Empty Icon={Award} title="No certificates yet">
                  <p>
                    {credits >= 0.1
                      ? "Choose Issue certificate to spend credits."
                      : "Log a climate action to earn your first credits."}
                  </p>
                </Empty>
              </div>
            )}
            <section className="collection">
              {data.certs.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    select(c);
                    open("Certificate details");
                  }}
                >
                  <Certificate item={c} />
                </button>
              ))}
            </section>
          </>
        )}
        {page === 5 && <Report {...{ rows, days, goal, total }} />}
        {page === 5 && base && (
          <section className="card archives">
            <div className="between">
              <h2>Saved reports</h2>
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
            {!data.reports.length && (
              <p>Request a PDF to keep a copy in your account.</p>
            )}
            {data.reports.map((r) => (
              <div key={r.id} className="line between">
                <div>
                  {r.title || r.type}
                  <small>
                    {r.created_at && new Date(r.created_at).toLocaleString()}
                  </small>
                </div>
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
        {page === 5 && (
          <section className="card">
            <h2>Activity history</h2>
            <ActivityList rows={rows} detail={detail} />
          </section>
        )}
      </main>
      {modal && (
        <Dialog title={modal} close={() => open("")}>
          {modal === "Log activity" && <Log {...{ save, busy }} />}
          {modal === "Activity details" && (
            <>
              <div className="paper receipt">
                <span className="badge">
                  {React.createElement(icons[selected.k] || Leaf)}
                </span>
                <h3>{selected.name}</h3>
                <p>
                  {selected.date} · {selected.qty} {kinds[selected.k]?.[2]}
                </p>
                <h2>
                  {selected.kg
                    ? amountText(selected.kg) + " kg CO₂e"
                    : "Climate action"}
                </h2>
              </div>
              <button
                onClick={() => {
                  open("");
                  go(1, categories[kinds[selected.k]?.[1] ?? 4]);
                }}
              >
                See related activities <ArrowRight size={16} />
              </button>
            </>
          )}
          {modal === "Certificate details" && (
            <>
              <Certificate item={selected} />
              <p>
                Activity record only. This certificate does not verify a carbon
                offset.
              </p>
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
              <p className="funds">
                {amountText(credits)} credits available.{" "}
                {base
                  ? "Internal points only. No verified offsets."
                  : "Simulation only. No real credits or offsets."}
              </p>
              <label>
                {issue ? "Project name" : "Recipient user ID"}
                <input
                  name="target"
                  placeholder={
                    issue ? "Activity name" : "Enter the recipient’s ID"
                  }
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
              {credits < 0.1 && (
                <p>Earn credits by logging cycling, walking or recycling.</p>
              )}
              <button disabled={busy || credits < 0.1} className="primary">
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
              <div className="identity flex">
                <span className="badge">
                  <SlidersHorizontal />
                </span>
                <div>
                  {name}
                  <small>
                    {base
                      ? "Online account"
                      : personal
                        ? "Personal workspace · This browser"
                        : "Demo workspace · This browser"}
                  </small>
                </div>
              </div>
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
              <details open>
                <summary>How is my footprint calculated?</summary>
                <p>
                  We total emissions in kilograms of carbon dioxide equivalent
                  (kg CO₂e) for the selected days, including today. The dashed
                  line shows the preceding period.
                </p>
              </details>
              <details>
                <summary>How do credits work?</summary>
                <p>
                  Log travel, energy or purchases to add emissions. Cycling,
                  walking and recycling count as climate actions. Credits do not
                  reduce your footprint.
                </p>
              </details>
              <details>
                <summary>Where can I change my budget?</summary>
                <p>
                  Open Settings and set a 30-day budget. The overview adjusts it
                  for your selected period.
                </p>
              </details>
              {!base && !personal && (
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
