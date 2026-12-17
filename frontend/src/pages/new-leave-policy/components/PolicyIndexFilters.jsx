import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import {
  accruals,
  binary,
  filterDefaults,
  params,
  statuses,
  scopes,
  policyLabel,
  target,
} from "../policyFields";

// Loaded options ও draft values থেকে original filter controls এবং actions তৈরি করে।
export default function PolicyIndexFilters({ model, print, setPrint }) {
  const { draft, setDraft, options, rows, loading, refresh, setQuery } = model;
  const definitions = [
    ["companyId", "Company", "companies"],
    ["newLeaveTypeId", "Leave type", "leaveTypes"],
    ["scopeType", "Scope", "scopes"],
    ["sectorId", "Sector", "sectors"],
    ["departmentId", "Department", "departments"],
    ["designationId", "Designation", "designations"],
    ["employeeId", "Employee", "employees"],
    ["accrualMethod", "Accrual method", "accruals"],
    ["status", "Status", "statuses"],
    ["active", "Active", "binary"],
    ["onDate", "On date", "date"],
    ["limit", "Record limit", "limits"],
  ];
  const groups = {
    ...options,
    scopes,
    accruals,
    statuses,
    binary,
    limits: [50, 100, 200, 500].map((n) => ({
      value: String(n),
      label: String(n),
    })),
  };
  const fields = definitions.map(([key, label, type]) => ({
    key,
    label,
    type: type === "date" ? "date" : "select",
    options: groups[type] || [],
    placeholder: type === "binary" ? "All" : "All " + label.toLowerCase() + "s",
    value: draft[key],
    onChange: (input) => setDraft((current) => ({ ...current, [key]: input })),
  }));
  const csv = rows.map((row) => ({
    Policy: policyLabel(row),
    Company: row.company?.nameEn,
    Scope: row.scopeType,
    Target: target(row),
    Accrual: row.accrualMethod,
    Monthly: row.monthlyDays,
    Yearly: row.yearlyDays,
    Status: row.status,
  }));
  return (
    <GlobalFilters
      title="Find leave policies"
      columns={4}
      fields={fields}
      loading={loading}
      onSearch={() => {
        setQuery({ ...draft });
        setPrint(false);
      }}
      onReset={() => {
        const next = filterDefaults();
        setDraft(next);
        setQuery(next);
        setPrint(false);
      }}
      onRefresh={refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.newLeavePolicy.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              onClick={() => setPrint((value) => !value)}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}
