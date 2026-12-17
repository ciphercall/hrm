import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import Icon from "@/components/ui/Icon";
import AttendanceOpsDefaultActions from "./AttendanceOpsDefaultActions";

const statusPill = {
  pending:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  approved:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  supervisor_approved:
    "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  online:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  offline:
    "bg-slate-200 text-slate-700 dark:bg-slate-600/40 dark:text-slate-200",
  active: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  inactive:
    "bg-slate-200 text-slate-700 dark:bg-slate-600/40 dark:text-slate-200",
};

// selected row, sorting এবং bulk action একই table layout-এ দেখায়।
export default function AttendanceOpsTable({
  tableTitle,
  columns,
  sortedRows,
  selectedRows,
  allSelected,
  toggleSelectAll,
  toggleRow,
  bulkAction,
  setBulkAction,
  applyBulkAction,
  sortConfig,
  toggleSort,
  sortIcon,
  actionRenderer,
  isLoading,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {tableTitle}
        </h2>
        <span className="text-xs font-semibold rounded-full px-2.5 py-1 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
          {sortedRows.length} records
        </span>
      </div>
      {selectedRows.length > 0 && (
        <div className="px-5 py-3 border-b border-blue-100 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 flex items-center gap-3">
          <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
            {selectedRows.length} selected
          </span>
          <SearchableNativeSelect
            value={bulkAction}
            onChange={(event) => setBulkAction(event.target.value)}
            className="rounded-lg border border-blue-200 dark:border-blue-500/30 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 px-2.5 py-1.5"
          >
            <option value="">Bulk Action</option>
            <option value="approve">Approve</option>
            <option value="reject">Reject</option>
            <option value="archive">Archive</option>
          </SearchableNativeSelect>
          <button
            type="button"
            onClick={applyBulkAction}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            Apply
          </button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                />
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold"
                >
                  {col.sortable === false ? (
                    col.label
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1.5 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                    >
                      <span>{col.label}</span>
                      <Icon icon={sortIcon(col.key)} className="text-sm" />
                    </button>
                  )}
                </th>
              ))}
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.length ? (
              sortedRows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedRows.includes(row.id)}
                      onChange={() => toggleRow(row.id)}
                    />
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      {col.render ? (
                        col.render(row[col.key], row)
                      ) : col.key === "status" ? (
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${statusPill[String(row[col.key]).toLowerCase()] || "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"}`}
                        >
                          {String(row[col.key] || "pending").replaceAll(
                            "_",
                            " "
                          )}
                        </span>
                      ) : (
                        (row[col.key] ?? "—")
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3">
                    {actionRenderer ? (
                      actionRenderer(row)
                    ) : (
                      <AttendanceOpsDefaultActions />
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length + 2}
                  className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  {isLoading
                    ? "Loading records..."
                    : "No records found with current filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
