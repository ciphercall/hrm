import React, { useMemo } from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import {
  formatDateTime,
  recipientTypeLabel,
  statusLabel,
  statusTone,
} from "../smsSendFields";

const shortText = (value) =>
  value == null || value === "" ? "—" : String(value);

function SmsHistoryExpanded({ data }) {
  const fields = [
    ["Full message", data.message, true],
    ["Provider response", data.providerMessage || data.providerStatus, false],
    ["Error", data.errorMessage, false],
    ["Attempts", data.attempts, false],
    ["Batch", data.batchId, false],
    ["Sent at", data.sentAt ? formatDateTime(data.sentAt) : "", false],
  ];
  return (
    <dl className="sms-send-detail-grid">
      {fields.map(([label, value, wide]) => (
        <div key={label} className={wide ? "sms-send-detail-wide" : undefined}>
          <dt>{label}</dt>
          <dd>{value === 0 ? "0" : shortText(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function SmsHistoryTable({
  rows = [],
  loading = false,
  currentPage = 1,
  rowsPerPage = 30,
  totalRows = 0,
  summary = {},
  onPageChange,
  onRowsPerPageChange,
  onRetry,
  retryingId = null,
}) {
  const csv = useMemo(
    () =>
      rows.map((row) => ({
        ID: row.id,
        Batch: row.batchId,
        When: formatDateTime(row.createdAt),
        Type: recipientTypeLabel(row.recipientType),
        Recipient: row.recipientName,
        Phone: row.recipientPhone,
        Message: row.message,
        Segments: row.segments,
        Status: statusLabel(row.status),
        "Provider status": row.providerStatus,
        "Provider message": row.providerMessage,
        Error: row.errorMessage,
        Attempts: row.attempts,
        "Sent at": row.sentAt ? formatDateTime(row.sentAt) : "",
      })),
    [rows]
  );

  const columns = useMemo(
    () => [
      {
        name: "When",
        minWidth: "150px",
        sortable: true,
        selector: (row) => row.createdAt || "",
        cell: (row) => <strong>{formatDateTime(row.createdAt)}</strong>,
      },
      {
        name: "Recipient",
        minWidth: "200px",
        cell: (row) => (
          <div className="employee-cell sms-send-cell">
            <strong>{shortText(row.recipientName)}</strong>
            <span
              className="global-table-status sms-send-type"
              data-status={statusTone(row.recipientType)}
            >
              <span className="btn">
                {recipientTypeLabel(row.recipientType)}
              </span>
            </span>
          </div>
        ),
      },
      {
        name: "Phone",
        minWidth: "130px",
        sortable: true,
        selector: (row) => row.recipientPhone || "",
        cell: (row) => <span>{shortText(row.recipientPhone)}</span>,
      },
      {
        name: "Message",
        minWidth: "260px",
        cell: (row) => (
          <span className="sms-send-clamp" title={row.message || ""}>
            {shortText(row.message)}
          </span>
        ),
      },
      {
        name: "Segments",
        width: "92px",
        sortable: true,
        selector: (row) => row.segments ?? 0,
        cell: (row) => <span>{shortText(row.segments)}</span>,
      },
      {
        name: "Status",
        width: "130px",
        cell: (row) => (
          <span
            className="sms-send-status"
            data-status={statusTone(row.status)}
          >
            {statusLabel(row.status)}
          </span>
        ),
      },
      {
        name: "Provider / Error",
        minWidth: "220px",
        cell: (row) => (
          <span
            className="sms-send-clamp"
            title={row.errorMessage || row.providerMessage || ""}
          >
            {shortText(
              row.errorMessage || row.providerMessage || row.providerStatus
            )}
          </span>
        ),
      },
      {
        name: "Actions",
        width: "120px",
        cell: (row) => (
          <Renderer permissions={[permissions.smsSend.create]}>
            <button
              type="button"
              className="sms-send-retry"
              onClick={() => onRetry?.(row)}
              disabled={loading || retryingId === row.id}
              title={`Retry message #${row.id}`}
            >
              <Icon
                icon="heroicons:arrow-path"
                className={retryingId === row.id ? "animate-spin" : ""}
              />
              {retryingId === row.id ? "Retrying…" : "Retry"}
            </button>
          </Renderer>
        ),
      },
    ],
    [loading, onRetry, retryingId]
  );

  const stats = [
    ["Total", totalRows],
    ["Sent", summary.sent || 0],
    ["Failed", summary.failed || 0],
    ["Skipped", summary.skipped || 0],
    ["Dry run", summary.dry_run || 0],
  ];

  return (
    <GlobalTable
      title="SMS History"
      description="Every queued, delivered and failed message for these filters."
      columns={columns}
      data={rows}
      loading={loading}
      currentPage={currentPage}
      rowsPerPage={rowsPerPage}
      totalRows={totalRows}
      rowsPerPageOptions={[30, 50, 100]}
      onPageChange={onPageChange}
      onRowsPerPageChange={onRowsPerPageChange}
      expandableRowsComponent={SmsHistoryExpanded}
      getRowLabel={(row) =>
        `${row.recipientName || "Recipient"} · ${row.recipientPhone || "no phone"}`
      }
      emptyMessage="No SMS messages match these filters yet."
      summary={
        <div className="circular-summary sms-send-summary">
          {stats.map(([label, count]) => (
            <span key={label}>
              <strong>{Number(count || 0).toLocaleString()}</strong> {label}
            </span>
          ))}
          <ExportCSV data={csv} />
        </div>
      }
    />
  );
}
