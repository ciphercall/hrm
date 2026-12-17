import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import {
  guestName,
  sectorNames,
  hasMeal,
  detailFields,
  statusOptions,
} from "../guestFields";

// Active filters-কে print report-এর summary section-এ রূপান্তর করে।
export const guestPrintSections = (query) => {
  const labels = {
    guestId: "Guest ID",
    name: "Guest name",
    phone: "Phone number",
    from: "Come from",
    status: "Status",
    start: "From date",
    end: "To date",
  };
  const fields = Object.entries(query)
    .filter(([, value]) => value)
    .map(([key, value]) => ({ label: labels[key], value }));
  return fields.length ? [{ title: "Applied filters", fields }] : [];
};

// Guest filters, date validation, reset, export ও print actions সরবরাহ করে।
export default function GuestIndexControls({
  filters,
  setFilters,
  query,
  setQuery,
  rows,
  loading,
  print,
  setPrint,
  refresh,
  setError,
}) {
  const fields = [
    ["guestId", "Guest ID", "text"],
    ["name", "Guest name", "text"],
    ["phone", "Phone number", "text"],
    ["from", "Come from", "text"],
    ["status", "Status", "select"],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type]) => ({
    key,
    label,
    type,
    options: key === "status" ? statusOptions : undefined,
    placeholder:
      key === "status" ? "All statuses" : "Search " + label.toLowerCase(),
    value: filters[key],
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  const csv = rows.map((row) => ({
    "Guest ID": row.guestId,
    Name: guestName(row),
    Phone: row.guestPhoneNumber,
    Type: row.guestType,
    Sectors: sectorNames(row),
    Meal: hasMeal(row) ? "Yes" : "No",
    "Come from": row.comeFrom,
    Arrival: row.comeDate,
    Departure: row.goDate,
    Status: row.status,
    ...Object.fromEntries(
      detailFields.map((field) => [field.label, field.value(row)])
    ),
  }));
  const search = () => {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("To date must be on or after From date.");
      return;
    }
    setError("");
    setQuery({ ...filters });
  };
  const reset = () => {
    const next = {
      guestId: "",
      name: "",
      phone: "",
      from: "",
      status: "",
      start: "",
      end: "",
    };
    setFilters(next);
    setQuery(next);
    setError("");
  };
  return (
    <GlobalFilters
      title="Find guests"
      fields={fields}
      loading={loading}
      onSearch={search}
      onReset={reset}
      onRefresh={refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.guest.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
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
