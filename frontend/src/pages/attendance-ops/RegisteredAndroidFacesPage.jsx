import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TableActionMenu from "@/components/ui/TableActionMenu";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import AndroidFaceDetails from "./AndroidFaceDetails";
import useRegisteredAndroidFaces from "./hooks/useRegisteredAndroidFaces";
import {
  text,
  defaults,
  employeeName,
  employeeLabel,
  deviceName,
  deviceKey,
  registeredAt,
  status,
  statusOptions,
  biometricMethodsLabel,
  canRevokeFingerprint,
  pdfColumns,
  csvRows,
} from "./androidFaceFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./RegisteredAndroidFaces.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// registry data থেকে device filter-এর unique option তৈরি করে label অনুসারে সাজায়।
function buildDeviceOptions(rows) {
  return [
    ...new Map(
      rows.map((row) => [
        deviceKey(row),
        { value: deviceKey(row), label: deviceName(row) },
      ])
    ).values(),
  ].sort((left, right) => left.label.localeCompare(right.label));
}

// বর্তমান draft values-কে global filter controls-এর field shape দেয়।
function buildFields(draft, setDraft, deviceOptions) {
  return [
    {
      key: "search",
      label: "Employee / PIN",
      placeholder: "Search name, code, model ID or PIN",
    },
    {
      key: "device",
      label: "Device",
      type: "select",
      placeholder: "All devices",
      options: deviceOptions,
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statusOptions,
    },
    { key: "from", label: "Registered · from date", type: "date" },
    { key: "to", label: "Registered · to date", type: "date" },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));
}

// active filter values print report-এর summary-তে সাজায়।
function buildSummary(fields, query) {
  return [
    {
      title: "Applied filters",
      fields: fields
        .filter((field) => query[field.key])
        .map((field) => ({
          label: field.label,
          value:
            field.options?.find((option) => option.value === query[field.key])
              ?.label || query[field.key],
        })),
    },
  ].filter((section) => section.fields.length);
}

// Android face registry list, detail, CSV ও print viewer উপস্থাপন করে।
export default function RegisteredAndroidFacesPage() {
  const state = useRegisteredAndroidFaces();
  const {
    rows,
    loading,
    busy,
    error,
    setError,
    draft,
    setDraft,
    query,
    setQuery,
    print,
    setPrint,
    selected,
    setSelected,
    reduced,
    load,
    view,
    revokeFingerprint,
    filtered,
  } = state;
  const deviceOptions = buildDeviceOptions(rows);
  const fields = buildFields(draft, setDraft, deviceOptions);
  const sections = buildSummary(fields, query);
  const errorBlock = error && (
    <div role="alert" className="employee-error">
      {error}
      <button type="button" disabled={loading} onClick={load}>
        Retry
      </button>
    </div>
  );

  // table columns-এ employee, device, registration, login method ও sync status দেখায়।
  const columns = [
    {
      name: "Employee",
      width: "20%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>
            {text(row.employee?.emp_id)} · Model ID {text(row.employee?.id)}
          </small>
        </div>
      ),
    },
    {
      name: "Device / PIN",
      width: "22%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{deviceName(row)}</strong>
          <small>PIN {text(row.zktecoPin)}</small>
          <small>{text(row.deviceIdentifier)}</small>
        </div>
      ),
    },
    {
      total: { Captures: "captureCount" },
      name: "Registration",
      width: "14%",
      sortable: true,
      selector: registeredAt,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{row.captureCount ?? 0} captures</strong>
          <small>{text(registeredAt(row))}</small>
        </div>
      ),
    },
    {
      name: "Login methods",
      width: "13%",
      sortable: true,
      selector: biometricMethodsLabel,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{biometricMethodsLabel(row)}</strong>
        </div>
      ),
    },
    {
      name: "Updated at",
      width: "13%",
      sortable: true,
      selector: (row) => row.updatedAt,
      cell: (row) => <span>{text(row.updatedAt)}</span>,
    },
    {
      name: "Status",
      width: "10%",
      cell: (row) => (
        <div className="employee-cell">
          <span
            className="android-face-status"
            data-status={status(row)}
            title="Synced from Android"
          >
            {status(row)}
          </span>
          <small>Synced from Android</small>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "8%",
      cell: (row) => (
        <TableActionMenu
          label={`Actions for registration ${row.id}`}
          items={[
            { label: "View", icon: "heroicons:eye", onClick: () => view(row) },
            ...(canRevokeFingerprint(row) && !busy && !loading
              ? [
                  {
                    label: "Revoke fingerprint",
                    icon: "heroicons:finger-print",
                    danger: true,
                    onClick: () => revokeFingerprint(row),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  if (selected)
    return (
      <div className="android-face-workspace">
        <AndroidFaceDetails row={selected} onBack={() => setSelected(null)} />
        {errorBlock}
      </div>
    );

  return (
    <div className="circular-workspace employee-workspace android-face-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>REGISTERED ANDROID FACES</h1>
          <p>
            Review employee identity, device bindings and synced face
            registrations.
          </p>
        </div>
      </header>
      <GlobalFilters
        title="Find Android face registrations"
        fields={fields}
        loading={loading || busy}
        onSearch={() => {
          if (draft.from && draft.to && draft.from > draft.to) {
            setError("To date must be on or after From date.");
            return;
          }
          setQuery({ ...draft });
          setError("");
        }}
        onReset={() => {
          const next = defaults();
          setDraft(next);
          setQuery(next);
          setError("");
        }}
        onRefresh={load}
        actions={
          <>
            <ExportCSV data={csvRows(filtered)} />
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
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Registered Android Faces"
                filename="registered-android-faces.pdf"
                columns={pdfColumns}
                data={filtered}
                getRowLabel={employeeLabel}
                summarySections={sections}
              />
            </Suspense>
          ) : (
            <GlobalTable
              showColumnTotals
              key={JSON.stringify(query)}
              title="Android Face Registry"
              description="Filters cover up to 200 registrations returned by the Android registry."
              columns={columns}
              data={filtered}
              loading={loading}
              getRowLabel={employeeLabel}
              summary={
                <>
                  {[
                    ["Registrations", filtered.length],
                    [
                      "Active",
                      filtered.filter((row) => status(row) === "active").length,
                    ],
                    [
                      "Revoked",
                      filtered.filter((row) => status(row) === "revoked")
                        .length,
                    ],
                    [
                      "Captures",
                      filtered.reduce(
                        (sum, row) => sum + (Number(row.captureCount) || 0),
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
  );
}
