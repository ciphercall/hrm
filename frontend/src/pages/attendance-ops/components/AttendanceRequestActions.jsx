import TableActionMenu from "@/components/ui/TableActionMenu";
import { allowedDecisions } from "../attendanceRequestFields";

// row-এর view এবং permission অনুযায়ী approval decision menu সাজায়।
export default function AttendanceRequestActions({
  row,
  onView,
  onDecision,
  busy,
}) {
  // A row merged in from HRM has no local id, so View and the approval actions
  // (which PATCH a local request) cannot apply to it. Offering them would 404
  // or, worse, act on the wrong record.
  if (row.readOnly) {
    return (
      <TableActionMenu
        label={`Actions for request ${row.employee?.name || row.id}`}
        items={[
          {
            label: "Managed in HRM",
            icon: "heroicons:information-circle",
            onClick: () => {},
          },
        ]}
      />
    );
  }

  return (
    <TableActionMenu
      label={`Actions for request ${row.id}`}
      items={[
        { label: "View", icon: "heroicons:eye", onClick: () => onView(row) },
        ...(!busy
          ? allowedDecisions(row).map((action) => ({
              ...action,
              icon:
                action.decision === "approved"
                  ? "heroicons:check-circle"
                  : "heroicons:x-circle",
              danger: action.decision === "rejected",
              onClick: () => onDecision(row, action),
            }))
          : []),
      ]}
    />
  );
}
