import React, { useEffect, useMemo, useState } from "react";
import AttendanceOpsFilters from "./components/AttendanceOpsFilters";
import AttendanceOpsTable from "./components/AttendanceOpsTable";

// reusable attendance list wrapper; incoming page-specific records and callbacks remain props.
export default function AttendanceOpsPage({
  title,
  subtitle,
  tableTitle,
  columns,
  rows,
  statusOptions,
  actionRenderer,
  isLoading = false,
  errorMessage = "",
  headerActions = null,
  serverSideFiltering = false,
  onServerFiltersChange = null,
  filterExtensions = null,
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [bulkAction, setBulkAction] = useState("");
  const [selectedRows, setSelectedRows] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  // server-side pages-এ filter বদলালে নতুন মান parent callback-এ পাঠায়।
  useEffect(() => {
    if (!serverSideFiltering || typeof onServerFiltersChange !== "function")
      return;
    onServerFiltersChange({ status, from: fromDate, to: toDate });
  }, [serverSideFiltering, onServerFiltersChange, status, fromDate, toDate]);

  // text search, client-side status ও date filter প্রয়োগ করে।
  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const textMatch =
          !search ||
          Object.values(row).some((value) =>
            String(value).toLowerCase().includes(search.toLowerCase())
          );
        if (serverSideFiltering) return textMatch;
        const statusMatch =
          status === "all" || String(row.status).toLowerCase() === status;
        const dateValue = row.date || row.registeredAt || row.lastSeen || "";
        const fromMatch =
          !fromDate || !dateValue || String(dateValue) >= fromDate;
        const toMatch = !toDate || !dateValue || String(dateValue) <= toDate;
        return textMatch && statusMatch && fromMatch && toMatch;
      }),
    [rows, search, status, fromDate, toDate, serverSideFiltering]
  );

  // selected column-এর number/date/text value অনুযায়ী stable copy sort করে।
  const sortedRows = useMemo(() => {
    if (!sortConfig.key) return filteredRows;
    const column = columns.find((item) => item.key === sortConfig.key);
    if (!column) return filteredRows;
    const factor = sortConfig.direction === "desc" ? -1 : 1;
    const normalize = (value) => {
      if (value === null || value === undefined || value === "") return null;
      if (typeof value === "number") return value;
      const text = String(value).trim();
      if (!text) return null;
      const timestamp = Date.parse(text);
      if (!Number.isNaN(timestamp)) return timestamp;
      const numeric = Number(text);
      if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(text))
        return numeric;
      return text.toLowerCase();
    };
    const getValue = (row) =>
      normalize(
        typeof column.sortValue === "function"
          ? column.sortValue(row)
          : row[sortConfig.key]
      );
    return [...filteredRows].sort((left, right) => {
      const a = getValue(left);
      const b = getValue(right);
      if (a === b) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      if (typeof a === "number" && typeof b === "number")
        return (a - b) * factor;
      return (
        String(a).localeCompare(String(b), undefined, {
          numeric: true,
          sensitivity: "base",
        }) * factor
      );
    });
  }, [columns, filteredRows, sortConfig]);

  const allSelected =
    sortedRows.length > 0 && selectedRows.length === sortedRows.length;

  // প্রথম click ascending, দ্বিতীয় click descending, তৃতীয় click sorting সরায়।
  const toggleSort = (key) =>
    setSortConfig((current) =>
      current.key !== key
        ? { key, direction: "asc" }
        : current.direction === "asc"
          ? { key, direction: "desc" }
          : { key: null, direction: "asc" }
    );

  // sort direction অনুসারে header icon নির্ধারণ করে।
  const sortIcon = (key) =>
    sortConfig.key !== key
      ? "heroicons-outline:arrows-up-down"
      : sortConfig.direction === "asc"
        ? "heroicons-outline:arrow-up"
        : "heroicons-outline:arrow-down";

  // সব visible row অথবা একটি row select/unselect করে।
  const toggleSelectAll = () =>
    setSelectedRows((current) =>
      allSelected ? [] : sortedRows.map((row) => row.id)
    );
  const toggleRow = (id) =>
    setSelectedRows((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );

  // বর্তমান placeholder bulk action প্রয়োগের পর selection reset করে।
  const applyBulkAction = () => {
    if (!bulkAction || selectedRows.length === 0) return;
    setSelectedRows([]);
    setBulkAction("");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-gradient-to-r from-white via-slate-50 to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-800 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {subtitle}
            </p>
          </div>
          {headerActions}
        </div>
      </div>
      {errorMessage && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-200 px-4 py-3 text-sm">
          {errorMessage}
        </div>
      )}
      <AttendanceOpsFilters
        search={search}
        setSearch={setSearch}
        status={status}
        setStatus={setStatus}
        statusOptions={statusOptions}
        fromDate={fromDate}
        setFromDate={setFromDate}
        toDate={toDate}
        setToDate={setToDate}
        serverSideFiltering={serverSideFiltering}
        onServerFiltersChange={onServerFiltersChange}
        filterExtensions={filterExtensions}
      />
      <AttendanceOpsTable
        tableTitle={tableTitle}
        columns={columns}
        sortedRows={sortedRows}
        selectedRows={selectedRows}
        allSelected={allSelected}
        toggleSelectAll={toggleSelectAll}
        toggleRow={toggleRow}
        bulkAction={bulkAction}
        setBulkAction={setBulkAction}
        applyBulkAction={applyBulkAction}
        sortConfig={sortConfig}
        toggleSort={toggleSort}
        sortIcon={sortIcon}
        actionRenderer={actionRenderer}
        isLoading={isLoading}
      />
    </div>
  );
}
