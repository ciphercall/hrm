// events tab-এর filter, table row এবং pagination একই কাজের component-এ রাখি।
import { Pagination } from "./ZktecoDashboardPrimitives";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { SortableTH } from "./ZktecoDashboardPrimitives";
import { TD } from "./ZktecoDashboardPrimitives";
import { TH } from "./ZktecoDashboardPrimitives";

export default function ZktecoEventsPanel({ model }) {
  const {
    activeTab,
    applyFilters,
    bodyText,
    currentTabLoading,
    dimText,
    displayedEvents,
    eventsPage,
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
    tabLoading,
    toggleSort,
  } = model;
  return (
    <>
      {activeTab === "events" && (
        <div className="p-5 min-h-[560px]">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3 mb-5">
            <input
              className={filterInputCls}
              placeholder="Search event, user, device"
              value={filters.events.search}
              onChange={(e) =>
                setFilterValue("events", "search", e.target.value)
              }
            />
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.events.range}
              onChange={(e) =>
                setFilterValue("events", "range", e.target.value)
              }
            >
              <option value="24h">Last 24 hours</option>
              <option value="1h">Last hour</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="">All cached data</option>
            </SearchableNativeSelect>
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.events.device_sn}
              onChange={(e) =>
                setFilterValue("events", "device_sn", e.target.value)
              }
            >
              <option value="">All devices</option>
              {knownDevices.map((sn) => (
                <option key={`event-${sn}`} value={sn}>
                  {sn}
                </option>
              ))}
            </SearchableNativeSelect>
            <input
              className={filterInputCls}
              placeholder="PIN"
              value={filters.events.pin}
              onChange={(e) => setFilterValue("events", "pin", e.target.value)}
            />
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.events.direction}
              onChange={(e) =>
                setFilterValue("events", "direction", e.target.value)
              }
            >
              <option value="">All directions</option>
              <option value="entry">Entry</option>
              <option value="exit">Exit</option>
              <option value="n/a">N/A</option>
            </SearchableNativeSelect>
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.events.verify}
              onChange={(e) =>
                setFilterValue("events", "verify", e.target.value)
              }
            >
              <option value="">All verify types</option>
              <option value="fingerprint">Fingerprint</option>
              <option value="face">Face</option>
              <option value="card">Card</option>
              <option value="password">Password</option>
            </SearchableNativeSelect>
          </div>
          <div className="flex items-center justify-between gap-3 mb-4">
            <p className={`text-xs ${dimText}`}>
              Only parsed access uploads appear here. User syncs, heartbeats,
              and command polls stay in Raw Logs.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={filterGhostButtonCls}
                onClick={() => resetFilters("events")}
              >
                Reset
              </button>
              <button
                type="button"
                className={filterButtonCls}
                onClick={() => applyFilters("events")}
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
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  Event Time
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="pin"
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  PIN
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="event_label"
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  Event
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="event_category"
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  Category
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="door"
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  Door
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="in_out"
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  Direction
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="verify_label"
                  activeSort={sorts.events}
                  onSort={(key) => toggleSort("events", key)}
                >
                  Verify
                </SortableTH>
                <TH light={light}>Mask</TH>
              </tr>
            </thead>
            <tbody>
              {currentTabLoading && !displayedEvents.length ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-16 text-center text-slate-500 text-sm"
                  >
                    Loading access events…
                  </td>
                </tr>
              ) : null}
              {!currentTabLoading && displayedEvents.length ? (
                displayedEvents.map((e) => (
                  <tr key={e.id} className={`${rowHover} transition-colors`}>
                    <TD
                      light={light}
                      cls={`${light ? "text-slate-800" : "text-[#d8e5fb]"} text-sm font-medium`}
                    >
                      <div>{e.time}</div>
                      {e.recorded_at && e.recorded_at !== e.time ? (
                        <div
                          className={`text-[11px] font-normal ${light ? "text-slate-500" : "text-[#8ea4c0]"}`}
                        >
                          Received {e.recorded_at}
                        </div>
                      ) : null}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`px-3 py-1 rounded-md font-semibold text-sm ${light ? "bg-slate-100 text-slate-700" : "bg-[#334b70] text-[#d8e5fb]"}`}
                      >
                        {e.pin}
                      </span>
                    </TD>
                    <TD
                      light={light}
                      cls={`${light ? "text-slate-900" : "text-[#e6f0ff]"} font-medium`}
                    >
                      {e.event_label}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md font-medium ${light ? "bg-blue-100 text-blue-700" : "bg-blue-500/20 text-blue-300"}`}
                      >
                        <span>🔑</span>
                        {e.event_category}
                      </span>
                    </TD>
                    <TD light={light}>
                      <span className={light ? "text-slate-900" : bodyText}>
                        {e.door}
                      </span>
                    </TD>
                    <TD
                      light={light}
                      cls={`${light ? "text-slate-900 font-medium" : "text-emerald-500"}`}
                    >
                      ↙ {e.in_out}
                    </TD>
                    <TD
                      light={light}
                      cls={`${light ? "text-slate-900 font-medium" : "text-blue-500"}`}
                    >
                      {e.verify_label}
                    </TD>
                    <TD
                      light={light}
                      cls={`${light ? "text-slate-900 font-medium" : dimText}`}
                    >
                      {String(e.mask_flag).toLowerCase() === "no"
                        ? "No"
                        : e.mask_flag}
                    </TD>
                  </tr>
                ))
              ) : !currentTabLoading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-16 text-center text-slate-600 text-sm"
                  >
                    No access events matched the current filters
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          <Pagination
            p={eventsPage}
            onPage={(page) => loadTab("events", page)}
            light={light}
            loading={tabLoading.events}
          />
        </div>
      )}
    </>
  );
}
