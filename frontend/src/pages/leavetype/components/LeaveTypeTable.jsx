import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LeaveTypeActions, { LeaveTypeStatus } from "../LeaveTypeActions";
import { name, text, yes } from "../leaveTypeFields";

// Leave type rules, approval status, actions, and summary columns render করে।
export default function LeaveTypeTable({ model }) {
  const columns = [
    {
      name: "Leave type",
      sortable: true,
      selector: name,
      cell: (row) => (
        <div>
          <strong>{name(row)}</strong>
          <p>
            {text(row.code)} · #{row.id}
          </p>
        </div>
      ),
    },
    {
      name: "Company",
      selector: (row) => text(row.company?.nameEn || row.company?.name),
    },
    {
      name: "Entitlement",
      cell: (row) => (
        <div>
          <strong>{text(row.days)} days</strong>
          <p>{yes(row.isPaid) ? "Paid" : "Unpaid"}</p>
        </div>
      ),
    },
    {
      name: "Rules",
      cell: (row) => (
        <div>
          Yearly reset: {yes(row.resetYearly) ? "Yes" : "No"}
          <p>Negative balance: {yes(row.allowNegative) ? "Allowed" : "No"}</p>
        </div>
      ),
    },
    {
      name: "Description",
      selector: (row) => text(row.description),
      cell: (row) => text(row.description),
    },
    {
      name: "Status",
      cell: (row) => (
        <Renderer
          permissions={[permissions.leaveType.approved]}
          status={row.status}
        >
          <LeaveTypeStatus details={row} onSuccess={model.retry} />
        </Renderer>
      ),
    },
    {
      name: "Actions",
      width: "85px",
      cell: (row) => <LeaveTypeActions row={row} onSuccess={model.retry} />,
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(model.query)}
      title="Leave Type Overview"
      columns={columns}
      data={model.filtered}
      loading={model.loading}
      summary={
        <>
          <span>
            <strong>{model.filtered.length}</strong> Leave types
          </span>
          <span>
            <strong>
              {model.filtered.filter((row) => yes(row.isPaid)).length}
            </strong>{" "}
            Paid
          </span>
          <span>
            <strong>
              {model.filtered.filter((row) => row.status === "approved").length}
            </strong>{" "}
            Approved
          </span>
        </>
      }
    />
  );
}
