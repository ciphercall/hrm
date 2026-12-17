import React, { useEffect, useState } from "react";
import {
  FiActivity,
  FiCalendar,
  FiDollarSign,
  FiUserCheck,
  FiUserMinus,
  FiUsers,
} from "react-icons/fi";
import DashboardService from "@/services/DashboardService";

const toNumber = (value) => Number(String(value ?? 0).replace(/,/g, "")) || 0;

const EMPTY_STATS = [
  {
    title: "Total employees",
    value: null,
    icon: FiUsers,
    tone: "from-emerald-100 via-white to-teal-50 dark:from-emerald-900/50 dark:via-slate-800 dark:to-teal-950/50",
    accent: "text-emerald-700 dark:text-emerald-300",
    ring: "border-emerald-200/80 dark:border-emerald-700/50",
  },
  {
    title: "Present",
    value: null,
    icon: FiUserCheck,
    tone: "from-sky-100 via-white to-cyan-50 dark:from-sky-900/40 dark:via-slate-800 dark:to-cyan-950/40",
    accent: "text-sky-700 dark:text-sky-300",
    ring: "border-sky-200/80 dark:border-sky-700/50",
  },
  {
    title: "Absent",
    value: null,
    icon: FiUserMinus,
    tone: "from-rose-100 via-white to-orange-50 dark:from-rose-900/40 dark:via-slate-800 dark:to-orange-950/40",
    accent: "text-rose-700 dark:text-rose-300",
    ring: "border-rose-200/80 dark:border-rose-700/50",
  },
  {
    title: "On leave",
    value: null,
    icon: FiCalendar,
    tone: "from-violet-100 via-white to-indigo-50 dark:from-violet-900/40 dark:via-slate-800 dark:to-indigo-950/40",
    accent: "text-violet-700 dark:text-violet-300",
    ring: "border-violet-200/80 dark:border-violet-700/50",
  },
  {
    title: "Bazar deposits",
    value: null,
    icon: FiActivity,
    suffix: "Tk",
    tone: "from-amber-100 via-white to-yellow-50 dark:from-amber-900/40 dark:via-slate-800 dark:to-yellow-950/40",
    accent: "text-amber-700 dark:text-amber-300",
    ring: "border-amber-200/80 dark:border-amber-700/50",
  },
  {
    title: "Available bazar balance",
    value: null,
    icon: FiDollarSign,
    suffix: "Tk",
    tone: "from-teal-100 via-white to-emerald-50 dark:from-teal-900/40 dark:via-slate-800 dark:to-emerald-950/40",
    accent: "text-teal-700 dark:text-teal-300",
    ring: "border-teal-200/80 dark:border-teal-700/50",
  },
];

const GroupChart22 = () => {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const dashboard = new DashboardService();
    Promise.allSettled([
      dashboard.getSectorEmpcount(),
      dashboard.getAttendanceSummary(),
      dashboard.getBazarDepositSummary(),
      dashboard.getBazarDepositBalance(),
    ]).then(([employees, attendance, deposits, balances]) => {
      if (!active) return;
      const rows =
        attendance.status === "fulfilled" && Array.isArray(attendance.value)
          ? attendance.value
          : [];
      const employeeData =
        employees.status === "fulfilled" ? employees.value : null;
      const depositRows =
        deposits.status === "fulfilled" && Array.isArray(deposits.value)
          ? deposits.value
          : [];
      const balanceRows =
        balances.status === "fulfilled" && Array.isArray(balances.value)
          ? balances.value
          : [];
      const sum = (key) =>
        rows.reduce((total, row) => total + toNumber(row?.[key]), 0);

      setStats([
        {
          ...EMPTY_STATS[0],
          value:
            employeeData?.["Total Employees"] ??
            (employeeData?.["Sector-wise Employee Count"]
              ? Object.values(
                  employeeData["Sector-wise Employee Count"]
                ).reduce((total, count) => total + toNumber(count), 0)
              : null),
        },
        { ...EMPTY_STATS[1], value: rows.length ? sum("presentCount") : null },
        { ...EMPTY_STATS[2], value: rows.length ? sum("absentCount") : null },
        { ...EMPTY_STATS[3], value: rows.length ? sum("leaveCount") : null },
        {
          ...EMPTY_STATS[4],
          value: depositRows.length
            ? depositRows.reduce(
                (total, row) => total + toNumber(row?.totalAmount),
                0
              )
            : null,
        },
        {
          ...EMPTY_STATS[5],
          value: balanceRows.length
            ? balanceRows.reduce(
                (total, row) => total + toNumber(row?.balance),
                0
              )
            : null,
        },
      ]);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {stats.map((item, index) => {
        const Icon = item.icon;
        return (
          <article
            key={item.title}
            className={`dashboard-stat dashboard-stat--${index} group relative min-w-0 overflow-hidden rounded-xl border bg-gradient-to-br p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md ${item.tone} ${item.ring}`}
          >
            <Icon
              aria-hidden="true"
              className={`absolute -right-1 -top-1 h-16 w-16 opacity-[0.09] transition-transform duration-300 group-hover:scale-110 ${item.accent}`}
            />
            <div className="relative flex items-start justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-300">
                {item.title}
              </p>
              <span
                className={`rounded-lg bg-white/70 p-2 shadow-sm dark:bg-slate-950/30 ${item.value != null && toNumber(item.value) < 0 ? "text-rose-600 dark:text-rose-400" : item.accent}`}
              >
                <Icon size={16} />
              </span>
            </div>
            <p
              className={`relative mt-4 break-words text-xl font-bold tracking-tight tabular-nums ${item.value != null && toNumber(item.value) < 0 ? "text-rose-600 dark:text-rose-400" : item.accent}`}
            >
              {loading ? (
                <span className="inline-block h-7 w-20 animate-pulse rounded bg-slate-300/40 dark:bg-slate-500/30" />
              ) : item.value == null ? (
                "—"
              ) : (
                `${toNumber(item.value).toLocaleString()}${item.suffix ? ` ${item.suffix}` : ""}`
              )}
            </p>
          </article>
        );
      })}
    </div>
  );
};

export default GroupChart22;
