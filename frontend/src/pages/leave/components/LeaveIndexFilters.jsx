import React from "react";
import dayjs from "dayjs";
import Flatpickr from "react-flatpickr";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { duration, employeeName, statusOptions } from "../leaveFields";

// Search form, filter actions, CSV export, and permission-aware print toggleをまとめる。
export default function LeaveIndexFilters({
  model,
  print,
  setPrint,
  setSelected,
}) {
  const {
    filters,
    setFilters,
    choices,
    rows,
    loading,
    refresh,
    setQuery,
    resetFilters,
  } = model;
  const updateFilter = (key, input) =>
    setFilters((current) => ({ ...current, [key]: input }));
  const fields = [
    ["employee", "Employee", choices.employees],
    ["type", "Leave type", choices.types],
    ["status", "Status", statusOptions],
  ].map(([key, label, options]) => ({
    key,
    label,
    type: "select",
    options,
    value: filters[key],
    placeholder: "All " + label.toLowerCase() + "s",
    onChange: (input) => updateFilter(key, input),
  }));
  for (const [key, label, limits] of [
    ["startDate", "Start date", { maxDate: filters.endDate }],
    ["endDate", "End date", { minDate: filters.startDate }],
  ]) {
    fields.push({
      key,
      label,
      icon: "heroicons:calendar-days",
      render: ({ inputId }) => (
        <Flatpickr
          id={inputId}
          className="leave-date-input"
          placeholder="dd-mm-yy"
          value={filters[key] ? dayjs(filters[key]).toDate() : ""}
          options={{
            dateFormat: "d-m-y",
            disableMobile: true,
            ...Object.fromEntries(
              Object.entries(limits).map(([name, date]) => [
                name,
                date ? dayjs(date).toDate() : undefined,
              ])
            ),
          }}
          onChange={([date]) =>
            updateFilter(key, date ? dayjs(date).format("YYYY-MM-DD") : "")
          }
          onReady={(_, __, picker) =>
            picker.calendarContainer.classList.add("leave-date-calendar")
          }
        />
      ),
    });
  }
  const exportRows = rows.map((row) => ({
    Employee: employeeName(row),
    "Employee ID": row.employee?.emp_id,
    Type: row.leaveType?.lName,
    Start: row.startDate,
    End: row.endDate,
    Days: duration(row),
    Reason: row.reason,
    Note: row.note,
    "Created by": row.crBy,
    "Approved by": row.appBy,
    Status: row.status,
  }));
  return (
    <GlobalFilters
      title="Find leaves"
      fields={fields}
      columns={5}
      loading={loading}
      onSearch={() => {
        setSelected([]);
        setPrint(false);
        setQuery({ ...filters });
      }}
      onReset={() => {
        resetFilters();
        setSelected([]);
      }}
      onRefresh={refresh}
      actions={
        <>
          <ExportCSV data={exportRows} />
          <Renderer permissions={[permissions.leave.print]}>
            <button
              className="global-filters-link global-filters-print"
              type="button"
              onClick={() => setPrint((current) => !current)}
            >
              <Icon icon="heroicons:printer" />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}
