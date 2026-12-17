// users tab-এর filter, table row এবং pagination একই কাজের component-এ রাখি।
import { Icon } from "./ZktecoDashboardIcons";
import { Pagination } from "./ZktecoDashboardPrimitives";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { SortableTH } from "./ZktecoDashboardPrimitives";
import { TD } from "./ZktecoDashboardPrimitives";
import { TH } from "./ZktecoDashboardPrimitives";
import { syncBadge } from "./ZktecoDashboardPrimitives";

export default function ZktecoUsersPanel({ model }) {
  const {
    activeTab,
    applyFilters,
    currentTabLoading,
    displayedUsers,
    filterButtonCls,
    filterGhostButtonCls,
    filterInputCls,
    filters,
    knownDevices,
    light,
    loadTab,
    resetFilters,
    setDeleteTarget,
    setEditTarget,
    setFilterValue,
    sorts,
    tabLoading,
    toggleSort,
    usersPage,
  } = model;
  return (
    <>
      {activeTab === "users" && (
        <div className="p-5 min-h-[560px]">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 mb-5">
            <input
              className={filterInputCls}
              placeholder="Search name, PIN, emp ID, device"
              value={filters.users.search}
              onChange={(e) =>
                setFilterValue("users", "search", e.target.value)
              }
            />
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.users.device_sn}
              onChange={(e) =>
                setFilterValue("users", "device_sn", e.target.value)
              }
            >
              <option value="">All devices</option>
              {knownDevices.map((sn) => (
                <option key={`user-${sn}`} value={sn}>
                  {sn}
                </option>
              ))}
            </SearchableNativeSelect>
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.users.sync_status}
              onChange={(e) =>
                setFilterValue("users", "sync_status", e.target.value)
              }
            >
              <option value="">All sync states</option>
              <option value="synced">Synced</option>
              <option value="syncing">Syncing</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </SearchableNativeSelect>
            <div className="flex items-center gap-2 xl:col-span-2">
              <button
                type="button"
                className={filterGhostButtonCls}
                onClick={() => resetFilters("users")}
              >
                Reset
              </button>
              <button
                type="button"
                className={filterButtonCls}
                onClick={() => applyFilters("users")}
              >
                Apply Filters
              </button>
            </div>
          </div>
          <table className="w-full border-separate border-spacing-0">
            <thead>
              <tr
                className={
                  light
                    ? "border-b border-slate-200"
                    : "border-b border-white/[0.06]"
                }
              >
                <SortableTH
                  light={light}
                  sortKey="device_sn"
                  activeSort={sorts.users}
                  onSort={(key) => toggleSort("users", key)}
                >
                  Device
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="pin"
                  activeSort={sorts.users}
                  onSort={(key) => toggleSort("users", key)}
                >
                  PIN
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="name"
                  activeSort={sorts.users}
                  onSort={(key) => toggleSort("users", key)}
                >
                  Name
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="privilege"
                  activeSort={sorts.users}
                  onSort={(key) => toggleSort("users", key)}
                >
                  Privilege
                </SortableTH>
                <TH light={light}>Card</TH>
                <TH light={light}>Group</TH>
                <SortableTH
                  light={light}
                  sortKey="sync_status"
                  activeSort={sorts.users}
                  onSort={(key) => toggleSort("users", key)}
                >
                  Status
                </SortableTH>
                <TH light={light}>Actions</TH>
              </tr>
            </thead>
            <tbody>
              {currentTabLoading && !displayedUsers.length ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-16 text-center text-slate-500 text-sm"
                  >
                    Loading users…
                  </td>
                </tr>
              ) : null}
              {!currentTabLoading && displayedUsers.length ? (
                displayedUsers.map((u) => (
                  <tr
                    key={u.id}
                    className={`${light ? "hover:bg-slate-50 border-b border-slate-200" : "hover:bg-white/[0.02] border-b border-white/[0.04]"} transition-colors last:border-0`}
                  >
                    <TD light={light} cls="font-mono text-xs">
                      {u.device_sn}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono text-xs ${light ? "bg-slate-100 text-slate-700" : "bg-white/5"}`}
                      >
                        {u.pin}
                      </span>
                    </TD>
                    <TD
                      light={light}
                      cls={`font-medium ${light ? "text-slate-800" : ""}`}
                    >
                      <div>{u.employee?.name || u.name}</div>
                      <div
                        className={`text-xs ${light ? "text-slate-500" : "text-[#8ea4c0]"}`}
                      >
                        {u.employee?.emp_id || "Unlinked user"}
                      </div>
                    </TD>
                    <TD light={light} cls={light ? "text-slate-600" : ""}>
                      {u.privilege}
                    </TD>
                    <TD light={light} cls="text-slate-500">
                      {u.card_no || u.card || "—"}
                    </TD>
                    <TD light={light} cls="text-slate-500">
                      {u.group_id || u.group || "—"}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${syncBadge(u.sync_status, light)}`}
                      >
                        {u.sync_status}
                      </span>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setEditTarget(u)}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${light ? "text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200" : "text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10"}`}
                        >
                          {Icon.edit} Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                        >
                          {Icon.trash} Delete
                        </button>
                      </div>
                    </TD>
                  </tr>
                ))
              ) : !currentTabLoading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-16 text-center text-slate-600 text-sm"
                  >
                    No users matched the current filters
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          <Pagination
            p={usersPage}
            onPage={(page) => loadTab("users", page)}
            light={light}
            loading={tabLoading.users}
          />
        </div>
      )}
    </>
  );
}
