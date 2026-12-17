import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TableActionMenu from "@/components/ui/TableActionMenu";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import {
  text,
  defaults,
  deviceName,
  deviceType,
  sectorName,
  ownerName,
  userCount,
  detailFields,
  pdfColumns,
} from "./deviceFields";
import AttendanceDeviceDetails from "./AttendanceDeviceDetails";
import DeviceApprovalDialog from "./components/DeviceApprovalDialog";
import DeviceExpandedDetails from "./components/DeviceExpandedDetails";
import {
  DeviceStatus,
  default as buildColumns,
} from "./components/AttendanceDeviceColumns";
import { buildAttendanceDeviceFilters } from "./components/AttendanceDeviceFilters";
import useAttendanceDevices from "./hooks/useAttendanceDevices";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./AttendanceDevices.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Attendance device registry, approval actions ও report display উপস্থাপন করে।
export default function AttendanceDevicesPage() {
  const state = useAttendanceDevices();
  const {
    rows,
    loading,
    error,
    setError,
    sectors,
    choiceError,
    setChoiceRetry,
    draft,
    setDraft,
    query,
    setQuery,
    print,
    setPrint,
    selected,
    setSelected,
    approvalTarget,
    approvalSector,
    setApprovalSector,
    approvalError,
    setApprovalError,
    busy,
    reduced,
    load,
    startApprove,
    closeApproval,
    runAction,
    confirmApprove,
    openStatus,
    view,
    filtered,
  } = state;
  const { fields, sections } = buildAttendanceDeviceFilters(
    draft,
    setDraft,
    sectors,
    query
  );
  // Device-এর অনুমোদিত view/approval/reject/remove actions তৈরি করে।
  const actions = (row) => (
    <TableActionMenu
      label={`Actions for device ${row.id}`}
      items={[
        { label: "View", icon: "heroicons:eye", onClick: () => view(row) },
        ...(!busy && !loading
          ? [
              ...(row.canApprove
                ? [
                    {
                      label: "Assign & Approve",
                      icon: "heroicons:check-circle",
                      onClick: () => startApprove(row),
                    },
                  ]
                : []),
              ...(row.canReject
                ? [
                    {
                      label: "Reject",
                      icon: "heroicons:x-circle",
                      danger: true,
                      onClick: () => runAction(row, "reject"),
                    },
                  ]
                : []),
              ...(row.canRemove
                ? [
                    {
                      label: "Remove",
                      icon: "heroicons:trash",
                      danger: true,
                      onClick: () => runAction(row, "remove"),
                    },
                  ]
                : []),
            ]
          : []),
      ]}
    />
  );
  const columns = buildColumns({ busy, loading, openStatus, actions });
  const errorBlock = error && (
    <div className="employee-error" role="alert">
      {error}
      <button type="button" disabled={loading || busy} onClick={() => load()}>
        Retry
      </button>
    </div>
  );
  // Filter criteria যাচাই করে query/reset এবং report export update করে।
  const reset = () => {
    const next = defaults();
    setDraft(next);
    setQuery(next);
    setError("");
  };
  const search = () => {
    if (draft.from && draft.to && draft.from > draft.to) {
      setError("To date must be on or after From date.");
      return;
    }
    setQuery({ ...draft });
    setError("");
  };
  const csv = filtered.map((row) => ({
    "Device ID": row.id,
    Device: deviceName(row),
    Type: deviceType(row),
    Identifier: row.deviceIdentifier,
    Sector: sectorName(row),
    Owner: ownerName(row),
    "Last seen": row.lastSeen,
    Requests: row.requestCount ?? 0,
    "Users / Faces": userCount(row),
    Status: row.status,
    "Approval requirement": row.approvalRequirement?.message,
  }));
  return (
    <div className="attendance-device-workspace">
      {selected ? (
        <>
          <AttendanceDeviceDetails
            row={selected}
            onBack={() => setSelected(null)}
            actions={actions(selected)}
            status={
              <DeviceStatus
                row={selected}
                busy={busy}
                loading={loading}
                onChange={openStatus}
              />
            }
          />
          {errorBlock}
        </>
      ) : (
        <div className="circular-workspace employee-workspace">
          <header className="circular-page-heading">
            <div>
              <h1>ATTENDANCE DEVICES</h1>
              <p>
                Review attendance sources, sector assignments and device
                approvals.
              </p>
            </div>
          </header>
          <GlobalFilters
            title="Find attendance devices"
            fields={fields}
            loading={loading || busy}
            onSearch={search}
            onReset={reset}
            onRefresh={() => load()}
            actions={
              <>
                <ExportCSV data={csv} />
                <button
                  type="button"
                  className="global-filters-link global-filters-print"
                  aria-pressed={print}
                  onClick={() => setPrint((current) => !current)}
                >
                  <Icon
                    icon={print ? "heroicons:x-mark" : "heroicons:printer"}
                  />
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
                Retry sectors
              </button>
            </div>
          )}
          {errorBlock}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={print ? "print" : "table"}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {print ? (
                <Suspense
                  fallback={<p role="status">Preparing print viewer…</p>}
                >
                  <Viewer
                    title="Attendance Device Registry"
                    filename="attendance-devices.pdf"
                    columns={pdfColumns}
                    data={filtered}
                    detailFields={detailFields}
                    getRowLabel={deviceName}
                    summarySections={sections}
                  />
                </Suspense>
              ) : (
                <GlobalTable
                  showColumnTotals
                  key={JSON.stringify(query)}
                  title="Attendance Device Overview"
                  description="Filters cover up to 100 devices returned by the registry. Data refreshes automatically every 30 seconds."
                  columns={columns}
                  data={filtered}
                  loading={loading}
                  expandableRowsComponent={DeviceExpandedDetails}
                  getRowLabel={deviceName}
                  summary={
                    <>
                      {[
                        ["Devices", filtered.length],
                        [
                          "Approved",
                          filtered.filter((row) => row.status === "approved")
                            .length,
                        ],
                        [
                          "Pending",
                          filtered.filter((row) => row.status === "pending")
                            .length,
                        ],
                        [
                          "Requests",
                          filtered.reduce(
                            (sum, row) => sum + (Number(row.requestCount) || 0),
                            0
                          ),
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
      )}
      {approvalTarget && (
        <DeviceApprovalDialog
          row={approvalTarget}
          sectors={sectors}
          sector={approvalSector}
          onChange={(option) => {
            setApprovalSector(option);
            setApprovalError("");
          }}
          onClose={closeApproval}
          onContinue={confirmApprove}
          error={approvalError}
          choiceError={choiceError}
          onRetry={() => setChoiceRetry((current) => current + 1)}
        />
      )}
    </div>
  );
}
