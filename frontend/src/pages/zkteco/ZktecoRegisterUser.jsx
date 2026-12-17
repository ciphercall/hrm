import ZktecoDeviceUsersTable from "./components/ZktecoDeviceUsersTable";
import ZktecoRegistrationFields from "./components/ZktecoRegistrationFields";
import {
  Icon,
  STAT_CARDS,
  DeleteModal,
} from "./components/ZktecoRegisterPrimitives";
import useZktecoRegistration from "./hooks/useZktecoRegistration";
import { timeAgo } from "./zktecoApi";

export default function ZktecoRegisterUser({ embedded = false }) {
  const model = useZktecoRegistration(embedded);
  const {
    isDark,
    form,
    setForm,
    sectorOptions,
    devices,
    employeeOptions,
    employeeLoading,
    selectedEmployee,
    setSelectedEmployee,
    users,
    stats,
    submitting,
    editingId,
    setEditingId,
    statusText,
    statusPhase,
    statusError,
    setStatusError,
    registered,
    deleteTarget,
    setDeleteTarget,
    deleting,
    formCardRef,
    employeeSearchTimerRef,
    refreshAll,
    onSubmit,
    syncFromDevice,
    startEdit,
    cancelEdit,
    deleteUser,
    confirmDeleteUser,
    filteredDeviceOptions,
    selectedSectorOption,
    selectedDeviceOption,
    filteredUsers,
    light,
    inputCls,
    selectStyles,
  } = model;

  return (
    <div
      className={`${embedded ? "bg-transparent" : "min-h-screen bg-[#101b21]"} ${light ? "text-slate-900" : "text-slate-100"} font-sans`}
    >
      {deleteTarget && (
        <DeleteModal
          user={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDeleteUser}
          deleting={deleting}
          light={light}
        />
      )}

      {/* ── Header ────────────────────────────────────────── */}
      {!embedded && (
        <header className="sticky top-0 z-40 border-b border-[#243957] bg-[#0f203f]">
          <div className="max-w-[1400px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 rounded-xl bg-[#1d3558] border border-[#2f4a74] flex items-center justify-center text-blue-300">
                {Icon.users}
              </div>
              <div className="leading-tight">
                <p className="text-sm font-bold text-white tracking-tight">
                  ZKTeco ADMS
                </p>
                <p className="text-[10px] text-[#8ea4c0] uppercase tracking-widest">
                  User Registration
                </p>
              </div>
            </div>
            <nav className="flex items-center gap-1">
              <a
                href="/zkteco/dashboard"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-[#9ab0cc] hover:text-white hover:bg-[#1d3558] transition-colors"
              >
                Dashboard
              </a>
              <a
                href="/zkteco/register-user"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-white bg-[#27426b] border border-[#385680]"
              >
                Register Users
              </a>
            </nav>
            <button
              onClick={refreshAll}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium text-[#c5d6ef] hover:text-white bg-[#1b2e4f] hover:bg-[#27426b] border border-[#324c75] transition-all"
            >
              {Icon.sync} Refresh
            </button>
          </div>
        </header>
      )}

      <main
        className={`${embedded ? "w-full px-5 py-5" : "max-w-[1400px] mx-auto px-6 py-8"} space-y-6`}
      >
        {/* Error Banner */}
        {statusError && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 px-4 py-3 text-sm">
            <span className="flex-1">{statusError}</span>
            <button
              onClick={() => setStatusError("")}
              className="opacity-60 hover:opacity-100"
            >
              {Icon.x}
            </button>
          </div>
        )}

        {/* ── Stats Row ──────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {STAT_CARDS.map(({ key, label, description, from, to, ring, icon, accent }) => (
            <div
              key={key}
              className={`${light ? "rounded-2xl bg-white border border-slate-200 shadow-sm" : "rounded-2xl bg-[#1c2b32] border border-[#30434a] shadow-sm"} min-h-[142px] overflow-hidden border-t-[3px] p-4 transition-transform duration-200 hover:-translate-y-0.5`}
              style={{
                borderTopColor: accent,
                background: `linear-gradient(135deg, ${accent}14, transparent 68%), ${light ? "#ffffff" : "#1c2b32"}`,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <p
                  className={`text-[11px] font-semibold uppercase tracking-wider ${light ? "text-slate-500" : "text-slate-400"}`}
                >
                  {label}
                </p>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${from} ${to} shadow-sm ring-1 ${light ? "ring-white/70" : ring}`}
                >
                  {Icon[icon]}
                </div>
              </div>
              <p
                className={`mt-3 text-3xl font-bold tracking-tight ${light ? "text-slate-900" : "text-white"}`}
              >
                {stats[key] || 0}
              </p>
              <p className={`mt-1 text-xs ${light ? "text-slate-500" : "text-slate-400"}`}>
                {description}
              </p>
            </div>
          ))}
        </div>

        {/* ── Registration Form ──────────────────────────── */}
        <div
          ref={formCardRef}
          className={`${light ? "rounded-2xl bg-white border border-slate-200 shadow-sm" : "rounded-2xl bg-[#1c2b32] border border-[#30434a] shadow-sm"} overflow-hidden`}
        >
          {/* Form header */}
          <div
            className={`px-6 py-4 border-b flex items-center justify-between ${
              light
                ? editingId
                  ? "border-slate-200 bg-blue-50"
                  : "border-slate-200 bg-slate-50"
                : editingId
                  ? "border-[#30434a] bg-teal-900/20"
                  : "border-[#30434a] bg-emerald-900/10"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  editingId
                    ? "bg-blue-500/20 text-blue-400"
                    : "bg-emerald-500/20 text-emerald-400"
                }`}
              >
                {editingId ? Icon.edit : Icon.plus}
              </div>
              <div>
                <h2
                  className={`text-sm font-semibold ${light ? "text-slate-900" : "text-white"}`}
                >
                  {editingId ? "Edit Device User" : "Register New User"}
                </h2>
                <p
                  className={`text-xs mt-0.5 ${light ? "text-slate-500" : "text-slate-400"}`}
                >
                  {editingId
                    ? "Update user details and push to device"
                    : "Add a user and push fingerprint command to device"}
                </p>
              </div>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${light ? "text-slate-700 bg-white hover:bg-slate-100 border border-slate-200" : "text-slate-300 hover:text-white bg-[#24383f] hover:bg-[#30474e] border border-[#40545a]"}`}
              >
                {Icon.x} Cancel Edit
              </button>
            )}
          </div>

          <ZktecoRegistrationFields
            model={model}
            light={light}
            inputCls={inputCls}
            selectStyles={selectStyles}
          />

          {/* Command Status Banner */}
          {(statusText || registered) && (
            <div
              className={`mx-6 mb-6 rounded-xl p-4 ${light ? "bg-slate-50 border border-slate-200" : "bg-[#24383f] border border-[#40545a]"}`}
            >
              <div className="flex items-start gap-3">
                {statusPhase === "waiting" ? (
                  <span className="mt-0.5 h-4 w-4 rounded-full border-2 border-blue-400/40 border-t-blue-400 animate-spin shrink-0" />
                ) : statusPhase === "completed" ? (
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px] shrink-0">
                    ✓
                  </span>
                ) : statusPhase === "error" ? (
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center text-[10px] shrink-0">
                    !
                  </span>
                ) : (
                  <span className="mt-0.5 h-4 w-4 rounded-full border border-[#6b86ab] shrink-0" />
                )}
                <div className="text-sm">
                  {registered && (
                    <p
                      className={`font-medium mb-1 ${light ? "text-slate-900" : "text-slate-100"}`}
                    >
                      {registered.employee?.name || registered.name}{" "}
                      <span
                        className={
                          light
                            ? "text-blue-600 font-mono"
                            : "text-teal-300 font-mono"
                        }
                      >
                        ({registered.pin})
                      </span>{" "}
                      on {registered.deviceName || registered.device_sn}
                    </p>
                  )}
                  <p className={light ? "text-slate-700" : "text-slate-300"}>
                    {statusText || "Waiting for command status…"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User list rendering is isolated from registration form state. */}
        <ZktecoDeviceUsersTable
          light={light}
          users={filteredUsers}
          onEdit={startEdit}
          onDelete={deleteUser}
          timeAgo={timeAgo}
          icons={Icon}
        />
      </main>
    </div>
  );
}
