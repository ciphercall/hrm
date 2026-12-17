// status tab-এর filter, table row এবং pagination একই কাজের component-এ রাখি।
import { Pagination } from "./ZktecoDashboardPrimitives";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { SortableTH } from "./ZktecoDashboardPrimitives";
import { TD } from "./ZktecoDashboardPrimitives";

export default function ZktecoStatusPanel({ model }) {
  const {
    activeTab,
    applyFilters,
    bodyText,
    currentTabLoading,
    dimText,
    displayedStatusRows,
    filterButtonCls,
    filterGhostButtonCls,
    filterInputCls,
    filters,
    knownDevices,
    light,
    loadTab,
    resetFilters,
    rowHover,
    setFilterValue,
    sorts,
    statusPage,
    tabLoading,
    toggleSort,
  } = model;
  return (
    <>
      {activeTab === "status" && (
        <div className="p-5 min-h-[560px]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,280px)_minmax(0,220px)] gap-3 flex-1">
              <SearchableNativeSelect
                className={filterInputCls}
                value={filters.status.sn}
                onChange={(e) => setFilterValue("status", "sn", e.target.value)}
              >
                <option value="">All devices</option>
                {knownDevices.map((sn) => (
                  <option key={`status-${sn}`} value={sn}>
                    {sn}
                  </option>
                ))}
              </SearchableNativeSelect>
              <div className={`text-xs flex items-center ${dimText}`}>
                Sort the current page by time, device, sensor, relay, door, or
                alarm.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={filterGhostButtonCls}
                onClick={() => resetFilters("status")}
              >
                Reset
              </button>
              <button
                type="button"
                className={filterButtonCls}
                onClick={() => applyFilters("status")}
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
                  sortKey="time"
                  activeSort={sorts.status}
                  onSort={(key) => toggleSort("status", key)}
                >
                  Time
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="device_sn"
                  activeSort={sorts.status}
                  onSort={(key) => toggleSort("status", key)}
                >
                  Device
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="sensor"
                  activeSort={sorts.status}
                  onSort={(key) => toggleSort("status", key)}
                >
                  Sensor
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="relay"
                  activeSort={sorts.status}
                  onSort={(key) => toggleSort("status", key)}
                >
                  Relay
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="door"
                  activeSort={sorts.status}
                  onSort={(key) => toggleSort("status", key)}
                >
                  Door
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="alarm"
                  activeSort={sorts.status}
                  onSort={(key) => toggleSort("status", key)}
                >
                  Alarm
                </SortableTH>
              </tr>
            </thead>
            <tbody>
              {currentTabLoading && !displayedStatusRows.length ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-16 text-center text-slate-500 text-sm"
                  >
                    Loading door status…
                  </td>
                </tr>
              ) : null}
              {!currentTabLoading && displayedStatusRows.length ? (
                displayedStatusRows.map((entry) => (
                  <tr
                    key={entry.key}
                    className={`${rowHover} transition-colors`}
                  >
                    <TD
                      light={light}
                      cls={`${light ? "text-slate-800" : "text-[#d8e5fb]"} text-sm font-medium`}
                    >
                      {entry.time}
                    </TD>
                    <TD
                      light={light}
                      cls={`${light ? "text-blue-700" : "text-[#9ec1ea]"} font-medium`}
                    >
                      {entry.device_sn}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`inline-flex items-center gap-1 ${bodyText}`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${light ? "bg-slate-400" : "bg-[#7894b7]"}`}
                        />
                        {entry.sensor}
                      </span>
                    </TD>
                    <TD
                      light={light}
                      cls={light ? "text-blue-700" : "text-[#9ec1ea]"}
                    >
                      {entry.relay}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold ${light ? "bg-amber-100 text-amber-700" : "bg-amber-500/20 text-amber-300"}`}
                      >
                        🔐 {entry.door}
                      </span>
                    </TD>
                    <TD light={light} cls={dimText}>
                      {entry.alarm}
                    </TD>
                  </tr>
                ))
              ) : !currentTabLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-16 text-center text-slate-600 text-sm"
                  >
                    No door status logs matched the current filter
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          <Pagination
            p={statusPage}
            onPage={(page) => loadTab("status", page)}
            light={light}
            loading={tabLoading.status}
          />
        </div>
      )}
    </>
  );
}
