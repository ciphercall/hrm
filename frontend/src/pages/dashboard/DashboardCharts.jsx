import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { FiBarChart2, FiRefreshCw } from "react-icons/fi";
import Card from "@/components/ui/Card";
import DashboardService from "@/services/DashboardService";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const PALETTE = [
  "#10b981",
  "#38bdf8",
  "#6366f1",
  "#f59e0b",
  "#f472b6",
  "#14b8a6",
  "#8b5cf6",
  "#fb7185",
];
const numberValue = (value) =>
  Number(String(value ?? 0).replace(/,/g, "")) || 0;
const centerTextPlugin = {
  id: "dashboardDoughnutCenter",
  afterDraw(chart, _args, options) {
    if (!options?.value || !chart.getDatasetMeta(0)?.data?.length) return;
    const { x, y } = chart.getDatasetMeta(0).data[0].getProps(["x", "y"], true);
    const { ctx } = chart;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = options.color;
    ctx.font = "700 23px Inter, sans-serif";
    ctx.fillText(options.value, x, y - 7);
    ctx.fillStyle = options.mutedColor;
    ctx.font = "500 10px Inter, sans-serif";
    ctx.fillText("EMPLOYEES", x, y + 14);
    ctx.restore();
  },
};
ChartJS.register(centerTextPlugin);

const DashboardCharts = () => {
  const { darkMode } = useSelector((state) => state.layout);
  const [charts, setCharts] = useState({
    employees: {},
    attendance: [],
    deposits: [],
    balances: [],
  });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const service = new DashboardService();
    setLoading(true);
    setFailed(false);

    Promise.allSettled([
      service.getSectorEmpcount(),
      service.getAttendanceSummary(),
      service.getBazarDepositSummary(),
      service.getBazarDepositBalance(),
    ]).then(([employees, attendance, deposits, balances]) => {
      if (!active) return;
      setCharts({
        employees:
          employees.status === "fulfilled"
            ? employees.value?.["Sector-wise Employee Count"] || {}
            : {},
        attendance:
          attendance.status === "fulfilled" && Array.isArray(attendance.value)
            ? attendance.value
            : [],
        deposits:
          deposits.status === "fulfilled" && Array.isArray(deposits.value)
            ? deposits.value
            : [],
        balances:
          balances.status === "fulfilled" && Array.isArray(balances.value)
            ? balances.value
            : [],
      });
      setFailed(
        [employees, attendance, deposits, balances].some(
          (result) => result.status === "rejected"
        )
      );
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const textColor = darkMode ? "#dbeafe" : "#475569";
  const mutedColor = darkMode ? "#94a3b8" : "#64748b";
  const gridColor = darkMode
    ? "rgba(148,163,184,.12)"
    : "rgba(100,116,139,.13)";
  const tooltipOptions = {
    backgroundColor: darkMode ? "#0f172a" : "#0f172a",
    titleColor: "#f8fafc",
    bodyColor: "#e2e8f0",
    borderColor: "rgba(148,163,184,.25)",
    borderWidth: 1,
    padding: 12,
    cornerRadius: 10,
    displayColors: true,
    boxPadding: 5,
  };
  const legendOptions = {
    labels: {
      color: textColor,
      usePointStyle: true,
      pointStyle: "circle",
      boxWidth: 7,
      boxHeight: 7,
      padding: 16,
      font: { size: 11, weight: 600 },
    },
  };
  const employeeEntries = Object.entries(charts.employees).filter(
    ([, value]) => numberValue(value) > 0
  );

  const attendanceBySector = useMemo(() => {
    const grouped = new Map();
    charts.attendance.forEach((row) => {
      const name = row?.sectorName || row?.sector || row?.sectorId || "Unknown";
      const current = grouped.get(name) || {
        present: 0,
        absent: 0,
        leave: 0,
        holiday: 0,
      };
      current.present += numberValue(row?.presentCount);
      current.absent += numberValue(row?.absentCount);
      current.leave += numberValue(row?.leaveCount);
      current.holiday += numberValue(row?.holidayCount);
      grouped.set(name, current);
    });
    return [...grouped.entries()]
      .sort(
        (a, b) =>
          Object.values(b[1]).reduce((sum, value) => sum + value, 0) -
          Object.values(a[1]).reduce((sum, value) => sum + value, 0)
      )
      .slice(0, 8);
  }, [charts.attendance]);

  const bazarBySector = useMemo(() => {
    const grouped = new Map();
    [
      ...charts.deposits.map((row) => ({ ...row, kind: "deposit" })),
      ...charts.balances.map((row) => ({ ...row, kind: "balance" })),
    ].forEach((row) => {
      const name = row?.sectorName || row?.sector || "Unknown";
      const current = grouped.get(name) || { deposit: 0, balance: 0 };
      current[row.kind] += numberValue(
        row.kind === "deposit" ? row?.totalAmount : row?.balance
      );
      grouped.set(name, current);
    });
    return [...grouped.entries()]
      .sort((a, b) => b[1].deposit - a[1].deposit)
      .slice(0, 8);
  }, [charts.deposits, charts.balances]);

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: { legend: legendOptions, tooltip: tooltipOptions },
    scales: {
      x: {
        border: { display: false },
        ticks: {
          color: mutedColor,
          maxRotation: 0,
          autoSkip: true,
          font: { size: 10, weight: 500 },
        },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        border: { display: false, dash: [4, 5] },
        ticks: { color: mutedColor, padding: 8, font: { size: 10 } },
        grid: { color: gridColor },
      },
    },
  };

  const chartShell =
    "dashboard-chart-surface relative h-[270px] rounded-xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-white to-green-50 p-3 dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-slate-900/70 dark:to-green-950/30";
  const empty = (
    <div
      className={`${chartShell} flex items-center justify-center text-sm text-slate-500 dark:text-slate-400`}
    >
      No chart data available
    </div>
  );
  const cardClass =
    "h-full overflow-hidden border border-slate-200/70 dark:border-slate-700/70";
  const cardBody = "px-4 pb-4 pt-3";
  const badge = (label) => (
    <span className="rounded-full border border-teal-500/20 bg-teal-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
      {label}
    </span>
  );

  return (
    <section
      className="dashboard-analytics relative mb-5 overflow-hidden rounded-2xl border-[1.5px] border-emerald-300/60 bg-gradient-to-br from-emerald-400/10 via-white/50 to-transparent shadow-sm dark:border-emerald-400/20 dark:from-emerald-400/5 dark:via-white/[0.02]"
      aria-label="Dashboard charts"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-300/40 px-5 py-4 dark:border-emerald-400/15">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-300">
            <FiBarChart2 size={19} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Workforce analytics
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Live summaries from employee, attendance and meal services
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/60 bg-white/70 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60 dark:border-emerald-700/60 dark:bg-slate-900/50 dark:text-emerald-200 dark:hover:bg-emerald-950/60"
          aria-label="Refresh dashboard charts"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          <span>{loading ? "Updating" : "Refresh"}</span>
        </button>
      </header>
      <div className="grid grid-cols-12 gap-4 p-4 sm:gap-5 sm:p-5">
        <div className="col-span-12 xl:col-span-4">
          <Card
            className={cardClass}
            bodyClass={cardBody}
            title="Employees by sector"
            subtitle="All sectors · hover to see counts"
            headerslot={badge("People")}
          >
            {loading ? (
              <div className={`${chartShell} animate-pulse`} />
            ) : employeeEntries.length ? (
              <div className={chartShell}>
                <Doughnut
                  data={{
                    labels: employeeEntries.map(([name]) => name),
                    datasets: [
                      {
                        data: employeeEntries.map(([, value]) =>
                          numberValue(value)
                        ),
                        backgroundColor: PALETTE,
                        borderColor: darkMode ? "#111827" : "#ffffff",
                        borderWidth: 4,
                        hoverOffset: 8,
                        spacing: 3,
                        borderRadius: 5,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "72%",
                    layout: { padding: 4 },
                    plugins: {
                      dashboardDoughnutCenter: {
                        value: employeeEntries
                          .reduce(
                            (sum, [, value]) => sum + numberValue(value),
                            0
                          )
                          .toLocaleString(),
                        color: darkMode ? "#f8fafc" : "#0f172a",
                        mutedColor,
                      },
                      legend: { display: false },
                      tooltip: tooltipOptions,
                    },
                  }}
                />
              </div>
            ) : (
              empty
            )}
          </Card>
        </div>
        <div className="col-span-12 xl:col-span-4">
          <Card
            className={cardClass}
            bodyClass={cardBody}
            title="Attendance by sector"
            subtitle="Top 8 sectors by recorded attendance"
            headerslot={badge("Summary")}
          >
            {loading ? (
              <div className={`${chartShell} animate-pulse`} />
            ) : attendanceBySector.length ? (
              <div className={chartShell}>
                <Bar
                  data={{
                    labels: attendanceBySector.map(([name]) => name),
                    datasets: [
                      {
                        label: "Present",
                        data: attendanceBySector.map(([, row]) => row.present),
                        backgroundColor: "#10b981",
                        borderRadius: 5,
                        maxBarThickness: 18,
                      },
                      {
                        label: "Absent",
                        data: attendanceBySector.map(([, row]) => row.absent),
                        backgroundColor: "#f97373",
                        borderRadius: 5,
                        maxBarThickness: 18,
                      },
                      {
                        label: "Leave",
                        data: attendanceBySector.map(([, row]) => row.leave),
                        backgroundColor: "#8b5cf6",
                        borderRadius: 5,
                        maxBarThickness: 18,
                      },
                      {
                        label: "Holiday",
                        data: attendanceBySector.map(([, row]) => row.holiday),
                        backgroundColor: "#38bdf8",
                        borderRadius: 5,
                        maxBarThickness: 18,
                      },
                    ],
                  }}
                  options={barOptions}
                />
              </div>
            ) : (
              empty
            )}
          </Card>
        </div>
        <div className="col-span-12 xl:col-span-4">
          <Card
            className={cardClass}
            bodyClass={cardBody}
            title="Bazar by sector"
            subtitle="Top 8 sectors by bazar deposits"
            headerslot={badge("BDT")}
          >
            {loading ? (
              <div className={`${chartShell} animate-pulse`} />
            ) : bazarBySector.length ? (
              <div className={chartShell}>
                <Bar
                  data={{
                    labels: bazarBySector.map(([name]) => name),
                    datasets: [
                      {
                        label: "Deposits",
                        data: bazarBySector.map(([, row]) => row.deposit),
                        backgroundColor: "#10b981",
                        borderRadius: 5,
                        maxBarThickness: 24,
                      },
                      {
                        label: "Balance",
                        data: bazarBySector.map(([, row]) => row.balance),
                        backgroundColor: "#6366f1",
                        borderRadius: 5,
                        maxBarThickness: 24,
                      },
                    ],
                  }}
                  options={{
                    ...barOptions,
                    scales: {
                      ...barOptions.scales,
                      y: {
                        ...barOptions.scales.y,
                        ticks: {
                          ...barOptions.scales.y.ticks,
                          callback: (value) => Number(value).toLocaleString(),
                        },
                      },
                    },
                  }}
                />
              </div>
            ) : (
              empty
            )}
          </Card>
        </div>
        {failed && (
          <p className="col-span-12 -mt-2 text-xs text-slate-500 dark:text-slate-400">
            Some dashboard chart data could not be loaded.
          </p>
        )}
      </div>
    </section>
  );
};

export default DashboardCharts;
