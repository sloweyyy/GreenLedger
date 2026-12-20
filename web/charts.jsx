import React, { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Feather,
  Info,
  ChevronDown,
} from "lucide-react";
import { categories, palette, day, sum, kinds } from "./ledger";
export const fmt = (n) => Number(n.toFixed(1)).toLocaleString("en-US");
export const date = (d) =>
  new Date(d + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
export function Select({ items, value, set, label, children }) {
  return (
    <div className="select">
      {children}
      {items.find((x) => x[0] === value)?.[1]}
      <ChevronDown size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {items.map(([v, s]) => (
          <option key={v} value={v}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
export function Hero({ total, prev, days, goal, open }) {
  const Arrow = total <= prev ? ArrowDownRight : ArrowUpRight;
  return (
    <section className="hero">
      <div className="flex">
        <Feather />
        Carbon footprint
        <button
          className="plain"
          aria-label="About carbon footprint"
          onClick={() => open("Help")}
        >
          <Info size={15} />
        </button>
      </div>
      <div className="big">
        {fmt(total)} <span>kg CO₂e</span>
      </div>
      <div className="flex compare">
        {prev > 0 ? (
          <>
            <b className={total > prev ? "up" : ""}>
              <Arrow size={15} />
              {fmt(Math.abs(total / prev - 1) * 100)}%
            </b>{" "}
            vs previous {days} days
          </>
        ) : (
          "No previous period data"
        )}
      </div>
      <button className="goal" onClick={() => open("Settings")}>
        <span>
          {days}-day budget <ArrowUpRight size={14} />
        </span>
        <strong>
          {fmt(total)} / {fmt(goal)} kg
        </strong>
        <progress
          aria-label="Carbon budget used"
          value={Math.min(goal, total)}
          max={goal}
        />
        {total > goal && (
          <span className="over">{fmt(total - goal)} kg over budget</span>
        )}
      </button>
    </section>
  );
}
function curve(values) {
  const x = (i) => (i * 600) / (values.length - 1);
  return values.reduce(
    (path, y, i) =>
      i
        ? path +
          " C" +
          (x(i) - x(0.55)) +
          " " +
          values[i - 1] +
          " " +
          (x(i) - x(0.45)) +
          " " +
          y +
          " " +
          x(i) +
          " " +
          y
        : "M0 " + y,
    "",
  );
}
export function Trend({ rows, days }) {
  const [mode, set] = useState("Daily"),
    [hover, point] = useState(null);
  const step = mode === "Daily" ? 1 : 7;
  const n = Math.ceil(days / step);
  const series = (period) =>
    Array.from({ length: n }, (_, i) => {
      let end = period * days + (n - i - 1) * step;
      return sum(
        rows.filter(
          (r) =>
            r.date <= day(end) &&
            r.date >= day(Math.min(end + step - 1, (period + 1) * days - 1)),
        ),
      );
    });
  const a = series(0),
    b = series(1),
    top = Math.max(4, Math.ceil(Math.max(...a, ...b) / 4) * 4);
  const path = (ar) => curve(ar.map((v) => 180 - (v / top) * 180));
  const label = (i) => date(day((n - 1 - i) * step));
  const h = hover < n ? hover : null;
  return (
    <section className="card trend">
      <div className="between">
        <h2>Emissions trend</h2>
        <Select
          items={["Daily", "Weekly"]
            .filter((m) => days > 7 || m === "Daily")
            .map((m) => [m, m])}
          value={mode}
          set={set}
          label="Interval"
        />
      </div>
      <div className="legend">
        <span />
        This period
        <span />
        Previous period
      </div>
      <div className="plot">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="grid" key={i} style={{ bottom: i * 25 + "%" }}>
            <small>{(i * top) / 4}</small>
          </div>
        ))}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          onPointerLeave={() => point(null)}
          onPointerMove={(e) =>
            point(
              Math.round(
                ((e.clientX - e.currentTarget.getBoundingClientRect().left) /
                  e.currentTarget.clientWidth) *
                  (n - 1),
              ),
            )
          }
          role="slider"
          tabIndex={0}
          aria-label="Emissions in kilograms of CO₂ equivalent"
          aria-valuemin={1}
          aria-valuemax={n}
          aria-valuenow={(h ?? n - 1) + 1}
          aria-valuetext={
            label(h ?? n - 1) +
            ", " +
            fmt(a[h ?? n - 1]) +
            " kg, previous " +
            fmt(b[h ?? n - 1]) +
            " kg"
          }
          onFocus={() => point(n - 1)}
          onBlur={() => point(null)}
          onKeyDown={(e) => {
            const i = h ?? n - 1;
            const next = {
              ArrowLeft: i - 1,
              ArrowDown: i - 1,
              ArrowRight: i + 1,
              ArrowUp: i + 1,
              Home: 0,
              End: n - 1,
            }[e.key];
            if (next != null) {
              e.preventDefault();
              point(Math.max(0, Math.min(n - 1, next)));
            }
          }}
        >
          <defs>
            <linearGradient id="shade" x2="0" y2="1">
              <stop stopColor="#77ad92" stopOpacity=".32" />
              <stop offset="1" stopColor="#77ad92" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path
            d={path(b)}
            stroke="#a4aba8"
            strokeDasharray="4 5"
            fill="none"
            strokeWidth="1.7"
          />
          <path d={path(a) + " L600 180 H0 Z"} fill="url(#shade)" />
          <path
            key={mode}
            className="trace"
            pathLength="1"
            d={path(a)}
            stroke="#1c6346"
            strokeWidth="2.6"
            fill="none"
          />
        </svg>
        {Array.from({ length: Math.min(n, 6) }, (_, j) =>
          Math.round((j * (n - 1)) / (Math.min(n, 6) - 1)),
        ).map((i) => (
          <small key={i} style={{ left: (i / (n - 1)) * 100 + "%" }}>
            {label(i)}
          </small>
        ))}
        {h != null && (
          <div
            className="tip"
            style={{
              left: Math.min(85, Math.max(15, (h / (n - 1)) * 100)) + "%",
            }}
          >
            {label(h)} · {fmt(a[h])} kg
            <br />
            Previous · {fmt(b[h])} kg
          </div>
        )}
      </div>
    </section>
  );
}
export function Breakdown({ rows, filter }) {
  const total = sum(rows);
  let offset = 0;
  const slices = categories.map((name, i) => ({
    name,
    color: palette[i],
    pct: total
      ? (100 * sum(rows.filter((r) => (kinds[r.k]?.[1] ?? 4) === i))) / total
      : 0,
  }));
  return (
    <section className="card breakdown">
      <h2>By category</h2>
      <div className="split">
        <div className="ring">
          <svg viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="49"
              fill="none"
              stroke="#f0f2f1"
              strokeWidth="12"
            />
            {slices.map(({ name, color, pct }) => {
              const start = offset;
              offset += pct;
              return (
                <circle
                  key={name}
                  cx="60"
                  cy="60"
                  r="49"
                  fill="none"
                  stroke={color}
                  strokeWidth="12"
                  pathLength="100"
                  strokeDasharray={Math.max(pct * 0.8, pct - 0.8) + " 100"}
                  strokeDashoffset={-start}
                  transform="rotate(-90 60 60)"
                />
              );
            })}
          </svg>
          <div>
            {fmt(total)}
            <small>kg CO₂e</small>
          </div>
        </div>
        <div className="slices">
          {slices.map(({ name, color, pct }) => (
            <button key={name} onClick={() => filter(name)}>
              <i style={{ background: color }} />
              {name}
              <strong>{fmt(pct)}%</strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
