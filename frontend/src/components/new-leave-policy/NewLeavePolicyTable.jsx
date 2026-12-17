import StatusSelect from "@/components/common/StatusSelect";
import { IconEye, IconPencil, IconTrash } from "@/components/common/HeroIcons";

export default function NewLeavePolicyTable({
  rows = [],
  onDetails,
  onEdit,
  onDelete,
  onStatus,
}) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <tr>
            <th className="px-3 py-2 text-left">ID</th>
            <th className="px-3 py-2 text-left">Company</th>
            <th className="px-3 py-2 text-left">Leave Type</th>
            <th className="px-3 py-2 text-left">Scope</th>
            <th className="px-3 py-2 text-left">Target</th>
            <th className="px-3 py-2 text-left">Accrual</th>
            <th className="px-3 py-2 text-left">Days</th>
            <th className="px-3 py-2 text-left">Effective</th>
            <th className="px-3 py-2 text-left">Active</th>
            <th className="px-3 py-2 text-left">Status</th>
            <th className="px-3 py-2 text-center">Action</th>
          </tr>
        </thead>

        <tbody className="divide-y dark:divide-slate-800">
          {rows.map((r) => {
            const leaveLabel = r?.LeaveType ? ` ${r.LeaveType.lName}` : "-";

            const targetLabel =
              r.scopeType === "sector"
                ? r.sector?.name || "-"
                : r.scopeType === "department"
                  ? r.department?.name || "-"
                  : r.scopeType === "designation"
                    ? r.designation?.name || "-"
                    : r.scopeType === "employee"
                      ? `${r.employee?.emp_id ?? ""} ${
                          r.employee?.first_name ?? ""
                        } ${r.employee?.last_name ?? ""}`.trim() || "-"
                      : "Global";

            const daysLabel =
              r.accrualMethod === "monthly"
                ? (r.monthlyDays ?? "-")
                : r.accrualMethod === "yearly_fixed"
                  ? (r.yearlyDays ?? "-")
                  : "-";

            return (
              <tr
                key={r.id}
                className="hover:bg-slate-50 dark:hover:bg-slate-900"
              >
                <td className="px-3 py-2">{r.id}</td>
                <td className="px-3 py-2">{r.company?.nameEn || "-"}</td>
                <td className="px-3 py-2">{leaveLabel}</td>
                <td className="px-3 py-2 capitalize">{r.scopeType}</td>
                <td className="px-3 py-2">{targetLabel}</td>
                <td className="px-3 py-2">{r.accrualMethod}</td>
                <td className="px-3 py-2">{daysLabel}</td>
                <td className="px-3 py-2">
                  {r.effectiveFrom || "-"} → {r.effectiveTo || "-"}
                </td>
                <td className="px-3 py-2">{r.active ? "Yes" : "No"}</td>

                <td className="px-3 py-2">
                  <StatusSelect
                    value={r.status}
                    onChange={(v) => onStatus?.(r.id, v)}
                  />
                </td>

                <td className="px-3 py-2">
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      title="Details"
                      className="rounded-lg border p-2 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-900"
                      onClick={() => onDetails?.(r.id)}
                    >
                      <IconEye className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      title="Edit"
                      className="rounded-lg border p-2 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-900"
                      onClick={() => onEdit?.(r.id)}
                    >
                      <IconPencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      title="Delete"
                      className="rounded-lg border p-2 hover:bg-red-50 dark:border-slate-800 dark:hover:bg-red-950/30"
                      onClick={() => onDelete?.(r.id)}
                    >
                      <IconTrash className="h-4 w-4 text-red-600" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}

          {!rows.length && (
            <tr>
              <td
                colSpan={11}
                className="px-3 py-10 text-center text-slate-400"
              >
                No data found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
