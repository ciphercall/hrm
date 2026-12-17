import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import AttendanceRequestDetails from "./AttendanceRequestDetails";
import AttendanceRequestActions from "./components/AttendanceRequestActions";
import AttendanceRequestExpanded from "./components/AttendanceRequestExpanded";
import useAttendanceRequests from "./hooks/useAttendanceRequests";
import { PunchMeta } from "../attendance/PunchDetails";
import {
  defaults,
  employeeName,
  employeeLabel,
  sectorName,
  text,
  statusOptions,
  statusLabel,
  requestedTime,
  requestType,
  workflowStage,
  detailFields,
  pdfColumns,
} from "./attendanceRequestFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "../attendance/css/Attendance.css";
import "./AttendanceRequests.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// request page-এর filter controls active query হওয়ার আগ পর্যন্ত draft রাখে।
function buildFilterFields(draft, setDraft, sectors) {
  return [
    {
      key: "employeeId",
      label: "Employee PIN / ID",
      placeholder: "Exact employee PIN / ID",
    },
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      placeholder: "All sectors",
      options: sectors,
    },
    {
      key: "designation",
      label: "Designation",
      placeholder: "Exact designation",
    },
    { key: "department", label: "Department", placeholder: "Exact department" },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statusOptions,
    },
    { key: "from", label: "From date", type: "date" },
    { key: "to", label: "To date", type: "date" },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));
}

// active filters-কে viewer-এর summary format-এ map করে।
function buildFilterSummary(fields, query, sectors) {
  return [
    {
      title: "Applied filters",
      fields: fields
        .filter((field) => query[field.key])
        .map((field) => ({
          label: field.label,
          value:
            field.key === "sectorId"
              ? sectors.find((option) => option.value === query.sectorId)
                  ?.label || query.sectorId
              : field.key === "status"
                ? statusLabel(query.status)
                : query[field.key],
        })),
    },
  ].filter((section) => section.fields.length);
}

// Attendance request list, filter, detail view, decision এবং print viewer উপস্থাপন করে।
export default function AttendanceRequestsPage() {
  const state = useAttendanceRequests();
  const {
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    loading,
    error,
    setError,
    sectors,
    choiceError,
    choiceRetry,
    setChoiceRetry,
    print,
    setPrint,
    selected,
    setSelected,
    busy,
    reduced,
    load,
    decide,
    view,
  } = state;
  const fields = buildFilterFields(draft, setDraft, sectors);
  const sections = buildFilterSummary(fields, query, sectors);
  const row =
    selected && (rows.find((item) => item.id === selected.id) || selected);
  const actionsFor = (item) => (
    <AttendanceRequestActions
      row={item}
      onView={view}
      onDecision={decide}
      busy={busy || loading}
    />
  );

  // API error হলে একই query পুনরায় চালানোর retry control দেয়।
  const errorMessage = error && (
    <div role="alert" className="employee-error">
      {error}
      <button type="button" onClick={() => load(query)} disabled={loading}>
        Retry
      </button>
    </div>
  );
  if (row)
    return (
      <div className="attendance-request-workspace">
        <AttendanceRequestDetails
          row={row}
          onBack={() => setSelected(null)}
          actions={actionsFor(row)}
        />
        {errorMessage}
      </div>
    );

  return (
    <div className="circular-workspace employee-workspace attendance-request-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>ATTENDANCE REQUESTS</h1>
          <p>Review requested times and Team leader / HR approvals.</p>
        </div>
      </header>
      <GlobalFilters
        title="Find attendance requests"
        columns={4}
        fields={fields}
        loading={loading || busy}
        onSearch={() => {
          if (draft.from && draft.to && draft.from > draft.to) {
            setError("To date must be on or after From date.");
            return;
          }
          setQuery({ ...draft });
        }}
        onReset={() => {
          const next = defaults();
          setDraft(next);
          setQuery(next);
        }}
        onRefresh={() => load(query)}
        actions={
          <>
            <ExportCSV
              data={rows.map((item) => ({
                "Request ID": item.id,
                Employee: employeeName(item),
                "Employee PIN / ID": item.employee?.id,
                Sector: sectorName(item),
                Designation: item.employee?.designation,
                Department: item.employee?.department,
                Date: item.attDate,
                "Requested in time": item.requestedInTime,
                "Requested out time": item.requestedOutTime,
                "Request type": requestType(item),
                "Device type": item.deviceType,
                Workflow: workflowStage(item),
                Reason: item.reason,
                Status: statusLabel(item.status),
                "Device approval message": item.deviceApproval?.message,
              }))}
            />
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
              onClick={() => setPrint((current) => !current)}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </>
        }
      />
      {choiceError && (
        <div className="employee-error" role="alert">
          {choiceError}
          <button
            type="button"
            onClick={() => setChoiceRetry((current) => current + 1)}
          >
            Retry options
          </button>
        </div>
      )}
      {errorMessage}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={print ? "print" : "table"}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {print ? (
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Attendance Requests Report"
                filename="attendance-requests.pdf"
                data={rows}
                columns={pdfColumns}
                detailFields={detailFields}
                maxDetailColumns={3}
                getRowLabel={employeeLabel}
                summarySections={sections}
              />
            </Suspense>
          ) : (
            <GlobalTable
              showColumnTotals
              key={JSON.stringify(query)}
              title="Attendance Request Overview"
              description="Up to 100 requests matching the filters. Records refresh automatically every 30 seconds."
              data={rows}
              columns={[
                {
                  name: "Employee & team",
                  sortable: true,
                  selector: employeeName,
                  cell: (item) => (
                    <div className="employee-cell">
                      <strong>{employeeName(item)}</strong>
                      <small>
                        {text(item.employee?.id)} · {sectorName(item)}
                      </small>
                      <small>
                        {text(item.employee?.designation)} ·{" "}
                        {text(item.employee?.department)}
                      </small>
                    </div>
                  ),
                },
                {
                  name: "Schedule",
                  sortable: true,
                  selector: (item) => item.attDate,
                  cell: (item) => (
                    <div className="employee-cell attendance-write-punch">
                      <strong>{text(item.attDate)}</strong>
                      <small>{requestedTime(item)}</small>
                      <PunchMeta
                        side="in"
                        deviceType={item.requestedInDeviceType}
                        deviceIdentifier={item.requestedInDeviceIdentifier}
                        location={{
                          lat: item.lat,
                          lng: item.lng,
                          address: item.address,
                        }}
                        hasPunch={Boolean(item.requestedInDeviceType)}
                      />
                      <PunchMeta
                        side="out"
                        deviceType={item.requestedOutDeviceType}
                        deviceIdentifier={item.requestedOutDeviceIdentifier}
                        location={{
                          lat: item.lat,
                          lng: item.lng,
                          address: item.address,
                        }}
                        hasPunch={Boolean(item.requestedOutDeviceType)}
                      />
                    </div>
                  ),
                },
                {
                  name: "Request",
                  cell: (item) => (
                    <div className="employee-cell">
                      <strong>{requestType(item)}</strong>
                      <small>{text(item.deviceType)}</small>
                    </div>
                  ),
                },
                {
                  name: "Status / Workflow",
                  cell: (item) => (
                    <div className="employee-cell">
                      <span
                        className="request-status"
                        data-status={item.status}
                      >
                        {statusLabel(item.status)}
                      </span>
                      <small>{workflowStage(item)}</small>
                      {item.deviceApproval?.eligible === false && (
                        <small className="request-blocked">
                          {text(
                            item.deviceApproval?.message ||
                              "Device approval is required."
                          )}
                        </small>
                      )}
                    </div>
                  ),
                },
                { name: "Actions", width: "104px", cell: actionsFor },
              ]}
              loading={loading}
              expandableRowsComponent={AttendanceRequestExpanded}
              getRowLabel={employeeLabel}
              summary={
                <>
                  {[
                    ["Requests", rows.length],
                    [
                      "Pending",
                      rows.filter((item) => item.status === "pending").length,
                    ],
                    [
                      "Awaiting HR",
                      rows.filter(
                        (item) => item.status === "supervisor_approved"
                      ).length,
                    ],
                    [
                      "Approved",
                      rows.filter((item) => item.status === "approved").length,
                    ],
                    [
                      "Rejected",
                      rows.filter((item) => item.status === "rejected").length,
                    ],
                  ].map(([label, count]) => (
                    <span key={label}>
                      <strong>{count}</strong> {label}
                    </span>
                  ))}
                </>
              }
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
