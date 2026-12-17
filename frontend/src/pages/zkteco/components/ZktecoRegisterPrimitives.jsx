// Registration page-এর icon, card, table cell এবং delete confirmation UI আলাদা রাখি.
/* ── Icons ──────────────────────────────────────────────────── */
export const Icon = {
  users: (
    <svg
      className="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </svg>
  ),
  clock: (
    <svg
      className="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  send: (
    <svg
      className="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
      />
    </svg>
  ),
  check: (
    <svg
      className="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  shield: (
    <svg
      className="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      />
    </svg>
  ),
  sync: (
    <svg
      className="w-4 h-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  ),
  plus: (
    <svg
      className="w-4 h-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 4v16m8-8H4"
      />
    </svg>
  ),
  edit: (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
      />
    </svg>
  ),
  trash: (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  ),
  x: (
    <svg
      className="w-4 h-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  ),
  auto: (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M13 10V3L4 14h7v7l9-11h-7z"
      />
    </svg>
  ),
};

export const STAT_CARDS = [
  {
    key: "total_users",
    label: "Registered",
    description: "Device user profiles",
    accent: "#10b981",
    from: "from-emerald-600",
    to: "to-teal-500",
    ring: "ring-emerald-500/30",
    icon: "users",
  },
  {
    key: "pending_commands",
    label: "Pending",
    description: "Waiting to be sent",
    accent: "#f59e0b",
    from: "from-amber-600",
    to: "to-orange-500",
    ring: "ring-amber-500/30",
    icon: "clock",
  },
  {
    key: "sent_commands",
    label: "Sent",
    description: "Commands delivered",
    accent: "#0ea5e9",
    from: "from-blue-600",
    to: "to-cyan-500",
    ring: "ring-blue-500/30",
    icon: "send",
  },
  {
    key: "acked_commands",
    label: "Acknowledged",
    description: "Confirmed by device",
    accent: "#8b5cf6",
    from: "from-violet-600",
    to: "to-purple-500",
    ring: "ring-violet-500/30",
    icon: "check",
  },
];

export function Card({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl bg-[#1c2b32] border border-[#30434a] shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export const TH = ({ children, light = false }) => (
  <th
    className={`px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-wider border-b ${light ? "text-slate-500 border-slate-200" : "text-teal-200 border-[#30434a]"}`}
  >
    {children}
  </th>
);
export const TD = ({ children, cls = "", light = false }) => (
  <td
    className={`px-4 py-4 text-sm border-b ${light ? "text-slate-900 border-slate-200" : "text-slate-100 border-[#30434a]"} ${cls}`}
  >
    {children}
  </td>
);

export function DeleteModal({ user, onClose, onConfirm, deleting, light }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className={`absolute inset-0 ${light ? "bg-slate-900/25" : "bg-black/60 backdrop-blur-sm"}`}
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-sm rounded-2xl border p-6 text-center shadow-xl ${light ? "bg-white border-slate-200" : "bg-[#0f172a] border-white/10"}`}
      >
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${light ? "bg-rose-100 text-rose-600" : "bg-rose-500/15 text-rose-300"}`}
        >
          {Icon.trash}
        </div>
        <h3
          className={`text-base font-semibold mb-1 ${light ? "text-slate-900" : "text-white"}`}
        >
          Delete User
        </h3>
        <p
          className={`text-sm mb-5 ${light ? "text-slate-600" : "text-slate-400"}`}
        >
          Delete{" "}
          <strong className={light ? "text-slate-900" : "text-white"}>
            {user?.name}
          </strong>{" "}
          (PIN {user?.pin}) from the app now and queue the device delete?
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${light ? "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200" : "text-slate-300 bg-white/5 border-white/10 hover:bg-white/10"}`}
          >
            Cancel
          </button>
          <button
            disabled={deleting}
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 active:scale-[.98] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {deleting ? (
              <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
            ) : (
              Icon.trash
            )}
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
