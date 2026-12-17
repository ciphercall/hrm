import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LeaveActionMenu from "@/components/encaps/leaves/LeaveActionMenu";
import UpdateLeaveStatus from "@/components/encaps/leaves/UpdateLeaveStatus";
import { dateLabel, duration, employeeName, value } from "../leaveFields";

// Leave rows-এর selection, schedule, approval status, actions এবং totals সাজায়।
export default function LeaveOverviewTable({
  rows,
  loading,
  selected,
  setSelected,
  onRefresh,
  query,
}) {
  const selection = {
    name: "Select",
    width: "65px",
    cell: (row) => (
      <Renderer permissions={[permissions.leave.approved]}>
        <input
          type="checkbox"
          aria-label={"Select leave " + row.id}
          checked={selected.includes(row.id)}
          onChange={(event) =>
            setSelected((ids) =>
              event.target.checked
                ? [...ids, row.id]
                : ids.filter((id) => id !== row.id)
            )
          }
        />
      </Renderer>
    ),
  };
  const columns = [
    {
      name: "Employee",
      width: "190px",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div>
          <strong>{employeeName(row)}</strong>
          <p>
            {value(row.employee?.emp_id)} · Leave #{row.id}
          </p>
        </div>
      ),
    },
    {
      name: "Leave type",
      width: "130px",
      selector: (row) => row.leaveType?.lName,
    },
    {
      total: { Days: duration },
      name: "Schedule",
      width: "220px",
      sortable: true,
      selector: (row) => row.startDate,
      cell: (row) => (
        <div>
          {dateLabel(row.startDate)} – {dateLabel(row.endDate)}
          <p>{duration(row)} days</p>
        </div>
      ),
    },
    {
      name: "Reason",
      width: "180px",
      selector: (row) => value(row.reason),
    },
    { name: "Note", width: "170px", selector: (row) => value(row.note) },
    {
      name: "Approval details",
      width: "200px",
      cell: (row) => (
        <div>
          <div>
            <strong>Created:</strong> {value(row.crBy)}
          </div>
          <div>
            <strong>Approved:</strong> {value(row.appBy)}
          </div>
        </div>
      ),
    },
    {
      name: "Status",
      width: "100px",
      cell: (row) => (
        <Renderer
          permissions={[permissions.leave.approved]}
          status={row.status}
        >
          <UpdateLeaveStatus details={row} onSuccess={onRefresh} />
        </Renderer>
      ),
    },
    {
      name: "Actions",
      width: "64px",
      cell: (row) => <LeaveActionMenu row={row} onSuccess={onRefresh} />,
    },
  ];
  const summary = (
    <>
      <span>
        <strong>{rows.length}</strong> Leaves
      </span>
      <span>
        <strong>
          {rows.filter((row) => row.status === "approved").length}
        </strong>{" "}
        Approved
      </span>
      <span>
        <strong>{rows.reduce((sum, row) => sum + duration(row), 0)}</strong>{" "}
        Requested days
      </span>
    </>
  );
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(query)}
      title="Leave Overview"
      columns={[selection, ...columns]}
      data={rows}
      loading={loading}
      summary={summary}
    />
  );
}
