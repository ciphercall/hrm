// এই ফাইলে ড্যাশবোর্ডের shared table, pagination ও pure data helper রাখা হয়েছে।
import { Icon } from "./ZktecoDashboardIcons";

export const PAGE_SIZE = 8;
export const defaultPage = {
  current_page: 1,
  last_page: 1,
  total: 0,
  per_page: PAGE_SIZE,
};
export const initialTabLoading = {
  events: false,
  status: false,
  users: false,
  raw: false,
};
export const initialFilters = {
  events: {
    search: "",
    range: "24h",
    device_sn: "",
    pin: "",
    direction: "",
    verify: "",
  },
  status: { sn: "" },
  users: { search: "", device_sn: "", sync_status: "" },
  raw: { search: "", endpoint: "", method: "", sn: "" },
};
export const initialSorts = {
  events: { key: "time", direction: "desc" },
  status: { key: "time", direction: "desc" },
  users: { key: "synced_at", direction: "desc" },
  raw: { key: "created_at", direction: "desc" },
};

export const STAT_CARDS = [
  {
    key: "devices",
    label: "Devices",
    icon: "wifi",
    accent: "#0ea5e9",
    tint: "bg-sky-500/10 text-sky-500 ring-sky-500/20",
    from: "from-blue-600",
    to: "to-blue-400",
    ring: "ring-blue-500/30",
  },
  {
    key: "access",
    label: "Access Today",
    icon: "shield",
    accent: "#8b5cf6",
    tint: "bg-violet-500/10 text-violet-500 ring-violet-500/20",
    from: "from-violet-600",
    to: "to-violet-400",
    ring: "ring-violet-500/30",
  },
  {
    key: "users",
    label: "Users",
    icon: "users",
    accent: "#14b8a6",
    tint: "bg-teal-500/10 text-teal-500 ring-teal-500/20",
    from: "from-cyan-600",
    to: "to-cyan-400",
    ring: "ring-cyan-500/30",
  },
  {
    key: "logs",
    label: "Total Logs",
    icon: "log",
    accent: "#f59e0b",
    tint: "bg-amber-500/10 text-amber-500 ring-amber-500/20",
    from: "from-amber-600",
    to: "to-amber-400",
    ring: "ring-amber-500/30",
  },
  {
    key: "heartbeat",
    label: "Last Ping",
    icon: "clock",
    accent: "#f43f5e",
    tint: "bg-rose-500/10 text-rose-500 ring-rose-500/20",
    from: "from-rose-600",
    to: "to-rose-400",
    ring: "ring-rose-500/30",
  },
];

export const TABS = [
  { key: "events", label: "Access Events" },
  { key: "status", label: "Door Status" },
  { key: "users", label: "Users" },
  { key: "raw", label: "Raw Logs" },
];

export function normalizePage(data = {}, fallbackPerPage = PAGE_SIZE) {
  return {
    current_page: data.current_page || 1,
    last_page: data.last_page || 1,
    total: data.total || 0,
    per_page: data.per_page || fallbackPerPage,
  };
}

function compareValues(left, right) {
  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  return String(left ?? "").localeCompare(String(right ?? ""), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function sortRows(rows, sortConfig, accessors = {}) {
  if (!Array.isArray(rows) || rows.length < 2 || !sortConfig?.key) {
    return Array.isArray(rows) ? rows : [];
  }

  const accessor =
    accessors[sortConfig.key] || ((row) => row?.[sortConfig.key]);
  const multiplier = sortConfig.direction === "asc" ? 1 : -1;

  return [...rows].sort(
    (left, right) => multiplier * compareValues(accessor(left), accessor(right))
  );
}

export function syncBadge(status, light = false) {
  if (light) {
    const lightMap = {
      synced: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200",
      syncing: "bg-blue-100 text-blue-700 ring-1 ring-blue-200",
      failed: "bg-rose-100 text-rose-700 ring-1 ring-rose-200",
      pending: "bg-amber-100 text-amber-700 ring-1 ring-amber-200",
    };
    return (
      lightMap[status] || "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
    );
  }
  const map = {
    synced: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
    syncing: "bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/30",
    failed: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30",
    pending: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
  };
  return (
    map[status] || "bg-slate-500/15 text-slate-400 ring-1 ring-slate-500/30"
  );
}

/* ── Glass Card ──────────────────────────────────────────────── */
export function Card({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl bg-[#1c2b32] border border-[#30434a] shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

/* ── Pagination ──────────────────────────────────────────────── */
export function Pagination({ p, onPage, light = false, loading = false }) {
  const btn = (disabled) =>
    `p-1.5 rounded-lg transition-all ${disabled ? `opacity-30 cursor-not-allowed ${light ? "text-slate-400" : "text-slate-500"}` : light ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900" : "text-slate-300 hover:bg-[#30474e] hover:text-white"}`;
  return (
    <div
      className={`flex items-center justify-between mt-4 pt-4 border-t ${light ? "border-slate-200" : "border-[#30434a]"}`}
    >
      <span
        className={`text-xs ${light ? "text-slate-500" : "text-slate-400"}`}
      >
        Page{" "}
        <span
          className={`${light ? "text-slate-900" : "text-slate-100"} font-medium`}
        >
          {p.current_page}
        </span>{" "}
        of{" "}
        <span
          className={`${light ? "text-slate-900" : "text-slate-100"} font-medium`}
        >
          {p.last_page}
        </span>
        <span className={`ml-2 ${light ? "text-slate-500" : "text-slate-400"}`}>
          ({p.total} total)
        </span>
      </span>
      <div className="flex items-center gap-1">
        <button
          className={btn(loading || p.current_page <= 1)}
          disabled={loading || p.current_page <= 1}
          onClick={() => onPage(1)}
        >
          {Icon.chevDblL}
        </button>
        <button
          className={btn(loading || p.current_page <= 1)}
          disabled={loading || p.current_page <= 1}
          onClick={() => onPage(p.current_page - 1)}
        >
          {Icon.chevL}
        </button>
        <span
          className={`px-3 py-1 rounded-lg text-xs min-w-[3.75rem] text-center ${light ? "bg-slate-100 border border-slate-200 text-slate-800" : "bg-[#24383f] border border-[#40545a] text-slate-100"}`}
        >
          {loading ? "..." : p.current_page}
        </span>
        <button
          className={btn(loading || p.current_page >= p.last_page)}
          disabled={loading || p.current_page >= p.last_page}
          onClick={() => onPage(p.current_page + 1)}
        >
          {Icon.chevR}
        </button>
        <button
          className={btn(loading || p.current_page >= p.last_page)}
          disabled={loading || p.current_page >= p.last_page}
          onClick={() => onPage(p.last_page)}
        >
          {Icon.chevDblR}
        </button>
      </div>
    </div>
  );
}

/* ── Edit Modal ──────────────────────────────────────────────── */
/* ── Table Helpers ───────────────────────────────────────────── */
export const TH = ({ children, light = false }) => (
  <th
    className={`px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-wider border-b ${light ? "text-slate-500 border-slate-200" : "text-teal-200 border-[#30434a]"}`}
  >
    {children}
  </th>
);
export const TD = ({ children, cls = "", light = false }) => (
  <td
    className={`px-4 py-4 text-sm border-b ${light ? "text-slate-700 border-slate-200" : "text-slate-100 border-[#30434a]"} ${cls}`}
  >
    {children}
  </td>
);

export function SortableTH({
  children,
  sortKey,
  activeSort,
  onSort,
  light = false,
}) {
  const isActive = activeSort?.key === sortKey;
  const indicator = !isActive
    ? "↕"
    : activeSort.direction === "asc"
      ? "↑"
      : "↓";

  return (
    <th
      className={`px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-wider border-b ${light ? "text-slate-500 border-slate-200" : "text-teal-200 border-[#30434a]"}`}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1.5 transition-colors ${light ? "hover:text-slate-900" : "hover:text-white"}`}
      >
        <span>{children}</span>
        <span
          className={`${isActive ? (light ? "text-blue-600" : "text-blue-300") : light ? "text-slate-400" : "text-[#5f7ca4]"}`}
        >
          {indicator}
        </span>
      </button>
    </th>
  );
}

export function methodPill(method) {
  if (String(method).toUpperCase() === "GET")
    return "bg-blue-500/20 text-blue-300";
  return "bg-emerald-500/20 text-emerald-300";
}

export function rawTrafficPill(type, light = false) {
  const key = String(type || "other").toLowerCase();

  if (light) {
    const palette = {
      access_event: "bg-emerald-100 text-emerald-700",
      device_status: "bg-cyan-100 text-cyan-700",
      user_sync: "bg-amber-100 text-amber-700",
      transaction_snapshot: "bg-blue-100 text-blue-700",
      command_poll: "bg-slate-100 text-slate-700",
      command_result: "bg-violet-100 text-violet-700",
      heartbeat: "bg-rose-100 text-rose-700",
    };

    return palette[key] || "bg-slate-100 text-slate-600";
  }

  const palette = {
    access_event: "bg-emerald-500/15 text-emerald-300",
    device_status: "bg-cyan-500/15 text-cyan-300",
    user_sync: "bg-amber-500/15 text-amber-300",
    transaction_snapshot: "bg-blue-500/15 text-blue-300",
    command_poll: "bg-slate-500/15 text-slate-300",
    command_result: "bg-violet-500/15 text-violet-300",
    heartbeat: "bg-rose-500/15 text-rose-300",
  };

  return palette[key] || "bg-slate-500/15 text-slate-300";
}

export function donutStyleFrom(uploadStats = {}) {
  const entries = Object.entries(uploadStats || {}).filter(
    ([, value]) => Number(value) > 0
  );
  const total = entries.reduce((sum, [, value]) => sum + Number(value), 0);
  const palette = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#8b5cf6",
    "#f43f5e",
    "#06b6d4",
  ];
  if (!total) {
    return {
      background: "conic-gradient(#334155 0deg 360deg)",
      legend: [],
      total: 0,
    };
  }

  let current = 0;
  const segments = entries.map(([label, value], index) => {
    const angle = (Number(value) / total) * 360;
    const start = current;
    const end = current + angle;
    current = end;
    return {
      label,
      value: Number(value),
      start,
      end,
      color: palette[index % palette.length],
    };
  });

  const gradient = `conic-gradient(${segments.map((segment) => `${segment.color} ${segment.start}deg ${segment.end}deg`).join(", ")})`;
  return {
    background: gradient,
    legend: segments,
    total,
  };
}

/* ══════════════════════════════════════════════════════════════ */
