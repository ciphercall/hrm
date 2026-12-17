import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import HolidayService from "@/services/HolidayService";
import DepartmentService from "@/services/DepartmentService";
import HolidayActionMenu from "@/components/encaps/holidays/HolidayActionMenu";
import UpdateHolidayStatus from "@/components/encaps/holidays/UpdateHolidayStatus";
import HolidayIndexResults from "./components/HolidayIndexResults";
import {
  holidayName,
  departmentName,
  value,
  dateLabel,
  duration,
  types,
  statusOptions,
  filterDefaults,
  filterRows,
  pdfColumns,
} from "./holidayFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Holiday.css";
export default function HolidayIndex() {
  const [filters, setFilters] = useState(filterDefaults),
    [query, setQuery] = useState(filterDefaults),
    [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [print, setPrint] = useState(false),
    [retry, setRetry] = useState(0);
  const [departments, setDepartments] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const refresh = useCallback(() => setRetry((current) => current + 1), []);
  // filter dropdown-এর জন্য department তালিকা আনে এবং retry-তে পুনরায় চেষ্টা করে।
  useEffect(() => {
    let active = true;
    new DepartmentService()
      .getAll()
      .then((rows) => {
        if (active) {
          setDepartments(
            (rows || []).map((row) => ({
              value: String(row.id),
              label: row.name,
            }))
          );
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load department choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // holiday তালিকা refresh করে; নতুন request এলে আগের request বাতিল হয়।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new HolidayService()
      .getAll({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load holidays. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  const visible = useMemo(() => filterRows(rows, query), [rows, query]);
  const columns = useMemo(
    () => [
      {
        name: "Holiday",
        minWidth: "250px",
        sortable: true,
        selector: holidayName,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{holidayName(row)}</strong>
            <small>Holiday #{row.id}</small>
          </div>
        ),
      },
      {
        name: "Holiday type",
        minWidth: "130px",
        sortable: true,
        selector: (row) => row.holidayType,
        cell: (row) => value(row.holidayType),
      },
      {
        name: "Department",
        minWidth: "190px",
        sortable: true,
        selector: departmentName,
      },
      {
        name: "From date",
        minWidth: "185px",
        sortable: true,
        selector: (row) => row.startDate,
        cell: (row) => dateLabel(row.startDate),
      },
      {
        name: "To date",
        minWidth: "185px",
        sortable: true,
        selector: (row) => row.endDate,
        cell: (row) => dateLabel(row.endDate),
      },
      {
        total: true,
        name: "Duration",
        width: "120px",
        sortable: true,
        selector: duration,
        cell: (row) => <strong>{duration(row)} days</strong>,
      },
      {
        name: "Description",
        minWidth: "260px",
        cell: (row) => (
          <p className="holiday-description">{value(row.description)}</p>
        ),
      },
      {
        name: "Status",
        minWidth: "170px",
        cell: (row) => (
          <div
            className="global-table-status"
            data-status={String(row.status).toLowerCase()}
          >
            <Renderer
              permissions={[permissions.holiday.approved]}
              status={row.status}
            >
              <UpdateHolidayStatus
                details={row}
                label={row.status}
                onSuccess={refresh}
              />
            </Renderer>
          </div>
        ),
      },
      {
        name: "Actions",
        width: "80px",
        cell: (row) => <HolidayActionMenu row={row} onSuccess={refresh} />,
      },
    ],
    [refresh]
  );
  const fields = [
    ["name", "Holiday name", "text"],
    ["type", "Holiday type", "select", types],
    ["department", "Department", "select", departments],
    ["status", "Status", "select", statusOptions],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder:
      type === "select" ? `All ${label.toLowerCase()}s` : "Search by name",
    min: key === "end" ? filters.start : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  // date range ভুল হলে search আটকে দেয়, ঠিক থাকলে active filter প্রয়োগ করে।
  function search() {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("From date must be before or equal to To date.");
      return;
    }
    setError("");
    setQuery({ ...filters });
  }
  const csv = useMemo(
    () =>
      visible.map((row) =>
        Object.fromEntries(
          pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ])
        )
      ),
    [visible]
  );
  return (
    <div className="circular-workspace employee-workspace holiday-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>HOLIDAYS</h1>
          <p>Manage holiday schedules, departments and approval decisions.</p>
        </div>
        <Renderer permissions={[permissions.holiday.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/holiday-create"
          >
            <Icon icon="heroicons:plus" />
            Add holiday
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find holidays"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={() => {
          const next = filterDefaults();
          setFilters(next);
          setQuery(next);
          setError("");
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.holiday.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button
            type="button"
            onClick={() => setChoiceRetry((current) => current + 1)}
          >
            Retry choices
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" disabled={loading} onClick={refresh}>
            Retry
          </button>
        </div>
      )}
      <HolidayIndexResults
        print={print}
        visible={visible}
        query={query}
        columns={columns}
        loading={loading}
      />
    </div>
  );
}
