import React, { useEffect, useState } from "react";
import {
  FiSearch,
  FiUsers,
  FiCreditCard,
  FiTrendingUp,
  FiRefreshCw,
} from "react-icons/fi";
import DashboardService from "@/services/DashboardService";

const numeric = (value) => Number(String(value ?? 0).replace(/,/g, "")) || 0;
const format = (value) =>
  value.toLocaleString("en-BD", { maximumFractionDigits: 2 });
const definitions = [
  {
    key: "balances",
    title: "Available bazar balance",
    label: "Net available balance",
    icon: FiCreditCard,
    color: "text-indigo-600 dark:text-indigo-300",
    background: "bg-indigo-500/10",
    money: true,
  },
  {
    key: "deposits",
    title: "Bazar deposits",
    label: "Total sector deposits",
    icon: FiTrendingUp,
    color: "text-emerald-600 dark:text-emerald-300",
    background: "bg-emerald-500/10",
    money: true,
  },
  {
    key: "employees",
    title: "Employees by sector",
    label: "Total employees",
    icon: FiUsers,
    color: "text-sky-600 dark:text-sky-300",
    background: "bg-sky-500/10",
    money: false,
  },
];

export default function SectorOverview() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [hideZero, setHideZero] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    const service = new DashboardService();
    setLoading(true);
    Promise.allSettled([
      service.getBazarDepositBalance(),
      service.getBazarDepositSummary(),
      service.getSectorEmpcount(),
    ]).then((results) => {
      if (!active) return;
      const next = {};
      results.forEach((result, index) => {
        const key = definitions[index].key;
        if (result.status === "rejected") {
          next[key] = null;
          return;
        }
        const value = result.value;
        next[key] =
          key === "employees"
            ? Object.entries(value?.["Sector-wise Employee Count"] || {}).map(
                ([name, count]) => ({ name, value: numeric(count) })
              )
            : (Array.isArray(value) ? value : []).map((row) => ({
                name: row.sectorName || "Unknown sector",
                value: numeric(
                  key === "balances" ? row.balance : row.totalAmount
                ),
              }));
        next[key].sort((a, b) =>
          key === "balances" ? a.value - b.value : b.value - a.value
        );
      });
      setData(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  return (
    <section className="mb-5" aria-label="Sector overview">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Sector overview
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Bazar funds and workforce across all locations
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={hideZero}
              onChange={(event) => setHideZero(event.target.checked)}
              className="accent-emerald-600"
            />{" "}
            Hide zero balances
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <FiSearch className="text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search sectors…"
              aria-label="Search sectors"
              className="w-36 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 sm:w-44"
            />
          </label>
          <button
            type="button"
            disabled={loading}
            onClick={() => setRefresh((value) => value + 1)}
            aria-label="Refresh sector overview"
            className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-500 hover:text-emerald-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {definitions.map(
          ({ key, title, label, icon: Icon, color, background, money }) => {
            const rows = data[key] || [];
            const visible = rows.filter(
              (row) =>
                row.name.toLowerCase().includes(query.trim().toLowerCase()) &&
                !(key === "balances" && hideZero && row.value === 0)
            );
            const total = rows.reduce((sum, row) => sum + row.value, 0);
            const negative = rows.filter((row) => row.value < 0).length;
            return (
              <article
                key={key}
                aria-busy={loading}
                className={`sector-card sector-card--${key} min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800`}
              >
                <div className="sector-card-summary border-b border-slate-100 p-5 dark:border-slate-700">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {title}
                    </h3>
                    <span className={`rounded-xl p-2.5 ${color} ${background}`}>
                      <Icon size={19} />
                    </span>
                  </div>
                  <p
                    className={`text-2xl font-bold tracking-tight tabular-nums ${total < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}
                  >
                    {loading
                      ? "…"
                      : data[key] === null
                        ? "—"
                        : `${money ? "৳ " : ""}${format(total)}`}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {label}
                    </span>
                    {!loading && negative > 0 && key === "balances" && (
                      <span className="rounded-full bg-rose-500/10 px-2 py-1 font-medium text-rose-600 dark:text-rose-400">
                        {negative} negative
                      </span>
                    )}
                  </div>
                </div>
                <div className="sector-card-columns flex justify-between bg-slate-50 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/40 dark:text-slate-400">
                  <span>Sector</span>
                  <span>{money ? "Amount · BDT" : "Employees"}</span>
                </div>
                <div
                  className="h-[320px] overflow-y-auto overscroll-contain"
                  tabIndex={0}
                  aria-label={`${title} sector list`}
                >
                  {loading ? (
                    <div
                      className="space-y-4 p-5"
                      role="status"
                      aria-label="Loading sectors"
                    >
                      {[0, 1, 2, 3, 4, 5].map((item) => (
                        <div
                          key={item}
                          className="h-5 animate-pulse rounded bg-slate-100 dark:bg-slate-700"
                        />
                      ))}
                    </div>
                  ) : data[key] === null ? (
                    <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      Could not load data. Use refresh to retry.
                    </p>
                  ) : visible.length ? (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {visible.map((row, index) => (
                        <li
                          key={`${row.name}-${index}`}
                          className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
                        >
                          <span className="min-w-0 text-xs font-medium leading-5 text-slate-600 dark:text-slate-300">
                            {row.name}
                          </span>
                          <span
                            className={`shrink-0 text-sm font-semibold tabular-nums ${row.value < 0 ? "text-rose-600 dark:text-rose-400" : row.value === 0 ? "text-slate-400" : color}`}
                          >
                            {format(row.value)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      {rows.length
                        ? "No matching sectors"
                        : "No sector data available"}
                    </p>
                  )}
                </div>
                <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  {loading
                    ? "Loading sectors…"
                    : `${visible.length} of ${rows.length} sectors`}
                </div>
              </article>
            );
          }
        )}
      </div>
    </section>
  );
}
