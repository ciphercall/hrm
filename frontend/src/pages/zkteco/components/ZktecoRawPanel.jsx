// raw tab-এর filter, table row এবং pagination একই কাজের component-এ রাখি।
import { Pagination } from "./ZktecoDashboardPrimitives";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { SortableTH } from "./ZktecoDashboardPrimitives";
import { TD } from "./ZktecoDashboardPrimitives";
import { TH } from "./ZktecoDashboardPrimitives";
import { rawTrafficPill } from "./ZktecoDashboardPrimitives";
import { timeAgo } from "../zktecoApi";

export default function ZktecoRawPanel({ model }) {
  const {
    activeTab,
    applyFilters,
    currentTabLoading,
    dimText,
    displayedRawLogs,
    filterButtonCls,
    filterGhostButtonCls,
    filterInputCls,
    filters,
    knownDevices,
    light,
    loadTab,
    rawPage,
    resetFilters,
    setFilterValue,
    sorts,
    tabLoading,
    toggleSort,
  } = model;
  return (
    <>
      {activeTab === "raw" && (
        <div className="p-5 min-h-[560px]">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3 mb-5">
            <input
              className={filterInputCls}
              placeholder="Search endpoint, IP, body, device"
              value={filters.raw.search}
              onChange={(e) => setFilterValue("raw", "search", e.target.value)}
            />
            <input
              className={filterInputCls}
              placeholder="Endpoint, e.g. /iclock/cdata"
              value={filters.raw.endpoint}
              onChange={(e) =>
                setFilterValue("raw", "endpoint", e.target.value)
              }
            />
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.raw.method}
              onChange={(e) => setFilterValue("raw", "method", e.target.value)}
            >
              <option value="">All methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
            </SearchableNativeSelect>
            <SearchableNativeSelect
              className={filterInputCls}
              value={filters.raw.sn}
              onChange={(e) => setFilterValue("raw", "sn", e.target.value)}
            >
              <option value="">All devices</option>
              {knownDevices.map((sn) => (
                <option key={`raw-${sn}`} value={sn}>
                  {sn}
                </option>
              ))}
            </SearchableNativeSelect>
            <div className="flex items-center gap-2 xl:col-span-2">
              <button
                type="button"
                className={filterGhostButtonCls}
                onClick={() => resetFilters("raw")}
              >
                Reset
              </button>
              <button
                type="button"
                className={filterButtonCls}
                onClick={() => applyFilters("raw")}
              >
                Apply Filters
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 mb-4">
            <p className={`text-xs ${dimText}`}>
              Raw Logs include more than access events. Check the Type badge to
              distinguish user sync uploads from actual access traffic.
            </p>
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
                  sortKey="created_at"
                  activeSort={sorts.raw}
                  onSort={(key) => toggleSort("raw", key)}
                >
                  Time
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="traffic_type"
                  activeSort={sorts.raw}
                  onSort={(key) => toggleSort("raw", key)}
                >
                  Type
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="endpoint"
                  activeSort={sorts.raw}
                  onSort={(key) => toggleSort("raw", key)}
                >
                  Endpoint
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="method"
                  activeSort={sorts.raw}
                  onSort={(key) => toggleSort("raw", key)}
                >
                  Method
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="device_sn"
                  activeSort={sorts.raw}
                  onSort={(key) => toggleSort("raw", key)}
                >
                  Device
                </SortableTH>
                <SortableTH
                  light={light}
                  sortKey="ip"
                  activeSort={sorts.raw}
                  onSort={(key) => toggleSort("raw", key)}
                >
                  IP
                </SortableTH>
                <TH light={light}>Body</TH>
              </tr>
            </thead>
            <tbody>
              {currentTabLoading && !displayedRawLogs.length ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-16 text-center text-slate-500 text-sm"
                  >
                    Loading raw logs…
                  </td>
                </tr>
              ) : null}
              {!currentTabLoading && displayedRawLogs.length ? (
                displayedRawLogs.map((r) => (
                  <tr
                    key={r.id}
                    className={`${light ? "hover:bg-slate-50 border-b border-slate-200" : "hover:bg-white/[0.02] border-b border-white/[0.04]"} transition-colors last:border-0`}
                  >
                    <TD light={light} cls="text-slate-500 text-xs">
                      {r.created_at ? timeAgo(r.created_at) : "—"}
                    </TD>
                    <TD light={light}>
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium w-fit ${rawTrafficPill(r.traffic_type, light)}`}
                        >
                          {r.traffic_label || r.traffic_type || "Other traffic"}
                        </span>
                        {r.query_table || r.query_tablename ? (
                          <span
                            className={`font-mono text-[11px] ${light ? "text-slate-500" : "text-[#8ea4c0]"}`}
                          >
                            {[r.query_table, r.query_tablename]
                              .filter(Boolean)
                              .join(" / ")}
                          </span>
                        ) : null}
                      </div>
                    </TD>
                    <TD
                      light={light}
                      cls={`font-mono text-xs ${light ? "text-blue-600" : "text-blue-300"}`}
                    >
                      {r.endpoint}
                    </TD>
                    <TD light={light}>
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono text-[10px] ${light ? "bg-violet-100 text-violet-700" : "bg-violet-500/10 text-violet-300"}`}
                      >
                        {r.method}
                      </span>
                    </TD>
                    <TD light={light} cls="font-mono text-xs">
                      {r.device_sn || "—"}
                    </TD>
                    <TD light={light} cls="text-slate-500 text-xs">
                      {r.ip || "—"}
                    </TD>
                    <TD light={light}>
                      <span className="text-xs text-slate-500 font-mono">
                        {(r.raw_body_preview || r.raw_body || "").slice(
                          0,
                          80
                        ) || "—"}
                      </span>
                    </TD>
                  </tr>
                ))
              ) : !currentTabLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-16 text-center text-slate-600 text-sm"
                  >
                    No raw logs matched the current filters
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          <Pagination
            p={rawPage}
            onPage={(page) => loadTab("raw", page)}
            light={light}
            loading={tabLoading.raw}
          />
        </div>
      )}
    </>
  );
}
