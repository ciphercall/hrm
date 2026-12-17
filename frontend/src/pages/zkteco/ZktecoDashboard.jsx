import { EditModal, DeleteModal } from "./components/ZktecoDashboardModals";
import ZktecoEventsPanel from "./components/ZktecoEventsPanel";
import ZktecoStatusPanel from "./components/ZktecoStatusPanel";
import ZktecoUsersPanel from "./components/ZktecoUsersPanel";
import ZktecoRawPanel from "./components/ZktecoRawPanel";
import ZktecoDashboardSummary from "./components/ZktecoDashboardSummary";
import { Icon } from "./components/ZktecoDashboardIcons";
import { TABS } from "./components/ZktecoDashboardPrimitives";
import useZktecoDashboard from "./hooks/useZktecoDashboard";
import { timeAgo } from "./zktecoApi";

export default function ZktecoDashboard({ embedded = false }) {
  const model = useZktecoDashboard(embedded);
  const {
    activeTab,
    bodyText,
    cardShell,
    confirmDelete,
    dashboardTabModel,
    deleteTarget,
    deviceToSync,
    dimText,
    donut,
    editTarget,
    endpointMax,
    endpointStats,
    error,
    eventsPage,
    headingText,
    knownDevices,
    light,
    loading,
    modalSaving,
    refreshDashboard,
    saveEdit,
    setActiveTab,
    setDeleteTarget,
    setDeviceToSync,
    setEditTarget,
    setError,
    statValues,
    stats,
    syncUsers,
    usersPage,
  } = model;

  return (
    <div
      className={`${embedded ? "bg-transparent" : "min-h-screen bg-[#101b21]"} ${light ? "text-slate-800" : "text-slate-100"} font-sans`}
    >
      {/* Modals */}
      {editTarget && (
        <EditModal
          user={editTarget}
          onSave={saveEdit}
          onClose={() => setEditTarget(null)}
          saving={modalSaving}
          light={light}
          icons={Icon}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          user={deleteTarget}
          onConfirm={confirmDelete}
          onClose={() => setDeleteTarget(null)}
          deleting={modalSaving}
          light={light}
          icons={Icon}
        />
      )}

      {/* ── Header ──────────────────────────────────────────── */}
      {!embedded && (
        <header className="sticky top-0 z-40 border-b border-[#243957] bg-[#0f203f]">
          <div className="max-w-[1400px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 rounded-xl bg-[#1d3558] border border-[#2f4a74] flex items-center justify-center text-blue-300">
                {Icon.shield}
              </div>
              <div className="leading-tight">
                <p className="text-sm font-bold text-white tracking-tight">
                  ZKTeco ADMS
                </p>
                <p className="text-[10px] text-[#8ea4c0] uppercase tracking-widest">
                  Security PUSH Protocol
                </p>
              </div>
            </div>
            <nav className="flex items-center gap-1">
              <a
                href="/zkteco/dashboard"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-white bg-[#27426b] border border-[#385680]"
              >
                Dashboard
              </a>
              <a
                href="/zkteco/register-user"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-[#9ab0cc] hover:text-white hover:bg-[#1d3558] transition-colors"
              >
                Register Users
              </a>
            </nav>
            <button
              onClick={() => refreshDashboard()}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium text-[#c5d6ef] hover:text-white bg-[#1b2e4f] hover:bg-[#27426b] border border-[#324c75] transition-all disabled:opacity-60"
            >
              <span className={loading ? "animate-spin" : ""}>
                {Icon.refresh}
              </span>
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </header>
      )}

      <main
        className={`${embedded ? "w-full px-5 py-5" : "max-w-[1400px] mx-auto px-6 py-8"} space-y-6`}
      >
        {/* Error Banner */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 px-4 py-3 text-sm">
            <span className="flex-1">{error}</span>
            <button
              onClick={() => setError("")}
              className="opacity-60 hover:opacity-100"
            >
              {Icon.x}
            </button>
          </div>
        )}

        {/* Summary cards and device traffic are split into focused components. */}
        <ZktecoDashboardSummary
          statValues={statValues}
          cardShell={cardShell}
          dimText={dimText}
          headingText={headingText}
          bodyText={bodyText}
          light={light}
          deviceToSync={deviceToSync}
          setDeviceToSync={setDeviceToSync}
          knownDevices={knownDevices}
          syncUsers={syncUsers}
          endpointStats={endpointStats}
          endpointMax={endpointMax}
          donut={donut}
          devices={stats.devices || []}
          timeAgo={timeAgo}
        />

        {/* ── Tabbed Table Panel ────────────────────────────── */}
        <div className={cardShell}>
          <div
            className={`flex px-2 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-0 ${light ? "border-b border-slate-200" : "border-b border-[#30434a]"}`}
          >
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`px-5 py-3.5 text-sm font-medium whitespace-nowrap flex items-center gap-2 border-b-2 -mb-px transition-colors ${
                  activeTab === key
                    ? light
                      ? "text-teal-700 border-teal-600"
                      : "text-white border-[#4ea1ff]"
                    : light
                      ? "text-slate-500 hover:text-slate-800 border-transparent"
                      : "text-slate-400 hover:text-slate-100 border-transparent"
                }`}
              >
                {label}
                {key === "events" && eventsPage.total > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 text-[10px] font-bold">
                    {eventsPage.total}
                  </span>
                )}
                {key === "users" &&
                  (stats.total_users || usersPage.total) > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[10px] font-bold">
                      {stats.total_users || usersPage.total}
                    </span>
                  )}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-0">
            <ZktecoEventsPanel model={dashboardTabModel} />

            <ZktecoStatusPanel model={dashboardTabModel} />

            <ZktecoUsersPanel model={dashboardTabModel} />

            <ZktecoRawPanel model={dashboardTabModel} />
          </div>
        </div>
      </main>
    </div>
  );
}
