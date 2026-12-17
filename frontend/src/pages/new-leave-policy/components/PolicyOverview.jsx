import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import PolicyActions, { PolicyStatus } from "../PolicyActions";
import { leaveType, target, value, yes } from "../policyFields";

// Policy identity, scope, accrual, period, approval এবং row actions সাজায়।
function columns(refresh) {
  return [
    {
      name: "Policy / Company",
      sortable: true,
      selector: leaveType,
      cell: (row) => (
        <div>
          <strong>{leaveType(row)}</strong>
          <p>
            Policy #{row.id} · {value(row.company?.nameEn || row.company?.name)}
          </p>
        </div>
      ),
    },
    {
      name: "Scope & Target",
      cell: (row) => (
        <div>
          <strong>{value(row.scopeType)}</strong>
          <p>{target(row)}</p>
        </div>
      ),
    },
    {
      name: "Accrual",
      width: "150px",
      cell: (row) => (
        <div>
          {value(row.accrualMethod)}
          <p>
            {row.accrualMethod === "monthly"
              ? value(row.monthlyDays) + " days / month"
              : row.accrualMethod === "yearly_fixed"
                ? value(row.yearlyDays) + " days / year"
                : "Manual event"}
          </p>
        </div>
      ),
    },
    {
      name: "Eligibility",
      width: "180px",
      cell: (row) => (
        <div>
          <div>Probation: {value(row.probationMonths)} months</div>
          <p>Prorata on join: {yes(row.prorataOnJoin) ? "Yes" : "No"}</p>
          <p>
            Yearly prorata:{" "}
            {yes(row.yearlyProrataAfterProbation) ? "Yes" : "No"}
          </p>
        </div>
      ),
    },
    {
      name: "Compoff rules",
      width: "170px",
      cell: (row) => (
        <div>
          <div>Per holiday: {value(row.compoffDaysPerHolidayWork)} days</div>
          <p>Expiry: {value(row.compoffExpiryDays)} days</p>
        </div>
      ),
    },
    {
      name: "Monthly limits",
      width: "180px",
      cell: (row) => (
        <div>
          <div>Officer: {value(row.monthlyForOfficer)}</div>
          <p>Worker: {value(row.monthlyForWorker)}</p>
          <p>Supervisor: {value(row.monthlyForSupervisor)}</p>
        </div>
      ),
    },
    {
      name: "Effective period",
      width: "160px",
      sortable: true,
      selector: (row) => row.effectiveFrom,
      cell: (row) => (
        <div>
          {value(row.effectiveFrom)}
          <p>To {value(row.effectiveTo)}</p>
        </div>
      ),
    },
    {
      name: "Status / Approval",
      cell: (row) => (
        <div>
          <Renderer
            permissions={[permissions.newLeavePolicy.approved]}
            status={row.status}
          >
            <PolicyStatus details={row} onSuccess={refresh} />
          </Renderer>
          <p>
            {yes(row.active) ? "Active" : "Inactive"} · By {value(row.crBy)}
          </p>
          <p>Approved by {value(row.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "85px",
      cell: (row) => <PolicyActions row={row} onSuccess={refresh} />,
    },
  ];
}

// Policy-র মূল ও eligibility details একসাথে index table-এ render করে।
export default function PolicyOverview({
  rows,
  applied,
  query,
  loading,
  refresh,
}) {
  return (
    <GlobalTable
      showColumnTotals
      key={applied ? JSON.stringify(applied) : "initial"}
      title="Leave Policy Overview"
      description={
        "Records cover the selected API limit (" +
        (applied?.limit || query.limit) +
        ")."
      }
      columns={columns(refresh)}
      data={rows}
      loading={loading}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Policies
          </span>
          <span>
            <strong>{rows.filter((row) => yes(row.active)).length}</strong>{" "}
            Active
          </span>
          <span>
            <strong>
              {rows.filter((row) => row.status === "approved").length}
            </strong>{" "}
            Approved
          </span>
        </>
      }
    />
  );
}
