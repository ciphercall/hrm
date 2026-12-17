import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { employeeContent } from "../config/content";

// Native select-এর value-গুলোকে GlobalFilters-এর option shape-এ বদলায়।
const options = (values) => values.map((value) => ({ label: value, value }));

/** অনুসন্ধান field তৈরি করে draft filter state-এর সঙ্গে যুক্ত করে। */
function buildFields(filters, setFilters) {
  return employeeContent.filters.map(([key, label]) => ({
    key,
    label,
    value: filters[key],
    onChange: (value) =>
      setFilters((current) => ({ ...current, [key]: value })),
    type: ["blood_group", "status"].includes(key)
      ? "select"
      : ["start", "end"].includes(key)
        ? "date"
        : "text",
    placeholder: `${["blood_group", "status"].includes(key) ? "All" : "Enter"} ${label.toLowerCase()}`,
    options:
      key === "blood_group"
        ? options(employeeContent.bloodGroups)
        : key === "status"
          ? options(employeeContent.statuses)
          : undefined,
  }));
}

/** সার্চ, রিসেট, রিফ্রেশ, CSV ও print toggle controls একত্রে দেখায়। */
export default function EmployeeSearchPanel({
  filters,
  setFilters,
  loading,
  print,
  setPrint,
  employees,
  onSearch,
  onReset,
  onRefresh,
}) {
  const fields = buildFields(filters, setFilters);

  return (
    <GlobalFilters
      title={employeeContent.filterTitle}
      fields={fields}
      loading={loading}
      onSearch={onSearch}
      onReset={onReset}
      onRefresh={onRefresh}
      actions={
        <>
          <ExportCSV data={employees} />
          <Renderer permissions={[permissions.employee.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
              onClick={() => setPrint((value) => !value)}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? employeeContent.closePrint : employeeContent.openPrint}
            </button>
          </Renderer>
        </>
      }
    />
  );
}
