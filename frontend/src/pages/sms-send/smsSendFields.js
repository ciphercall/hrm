import dayjs from "dayjs";

export const MESSAGE_SEGMENT_LENGTH = 160;

export const recipientTypeOptions = [
  { value: "dealer", label: "Dealers" },
  { value: "vendor", label: "Vendors" },
  { value: "employee", label: "Employees" },
];

export const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
  { value: "skipped", label: "Skipped" },
  { value: "dry_run", label: "Dry run" },
];

const statusLabels = {
  pending: "Pending",
  sent: "Sent",
  failed: "Failed",
  skipped: "Skipped",
  dry_run: "Dry run",
};

const statusTones = {
  pending: "pending",
  sent: "approved",
  failed: "declined",
  skipped: "inactive",
  dry_run: "authorized",
  dealer: "selected",
  vendor: "waiting",
  employee: "authorized",
};

const typeLabels = {
  dealer: "Dealer",
  vendor: "Vendor",
  employee: "Employee",
};

const text = (input) => (input == null ? "" : String(input));

export function normalizeBdPhone(raw) {
  const digits = text(raw).replace(/\D/g, "");
  if (/^01\d{9}$/.test(digits)) return `88${digits}`;
  if (/^8801\d{9}$/.test(digits)) return digits;
  return "";
}

export function segmentCount(message) {
  const length = [...text(message)].length;
  return Math.max(1, Math.ceil(length / MESSAGE_SEGMENT_LENGTH));
}

export function characterCount(message) {
  return [...text(message)].length;
}

export function recipientKey(type, id) {
  return `${text(type)}:${text(id)}`;
}

export function renderPreview(message, recipient) {
  const values = {
    name: text(recipient?.name),
    code: text(
      recipient?.code ||
        recipient?.meta?.code ||
        recipient?.meta?.dealerCode ||
        recipient?.meta?.empId
    ),
    phone: text(recipient?.phone),
  };
  return text(message).replace(/\{(name|code|phone)\}/g, (match, key) =>
    values[key] ? values[key] : match
  );
}

export function statusLabel(status) {
  const key = text(status).trim().toLowerCase();
  if (!key) return "Unknown";
  if (statusLabels[key]) return statusLabels[key];
  return key
    .replace(/[_-]+/g, " ")
    .replace(/^./, (first) => first.toUpperCase());
}

export function statusTone(status) {
  const key = text(status).trim().toLowerCase();
  return statusTones[key] || "inactive";
}

export function recipientTypeLabel(type) {
  const key = text(type).trim().toLowerCase();
  if (!key) return "Recipient";
  if (typeLabels[key]) return typeLabels[key];
  return key
    .replace(/[_-]+/g, " ")
    .replace(/^./, (first) => first.toUpperCase());
}

export function formatDateTime(value) {
  if (value == null || value === "") return "—";
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format("DD MMM YYYY · hh:mm A") : text(value);
}

export function mergeRecipients(current = [], incoming = []) {
  const merged = new Map();
  [...current, ...incoming].forEach((recipient) => {
    if (!recipient || recipient.id == null) return;
    const key = recipientKey(recipient.type, recipient.id);
    if (!merged.has(key)) merged.set(key, recipient);
  });
  return [...merged.values()];
}

export function countByType(recipients = []) {
  return recipients.reduce((totals, recipient) => {
    const key = text(recipient?.type).toLowerCase();
    if (!key) return totals;
    totals[key] = (totals[key] || 0) + 1;
    return totals;
  }, {});
}

export const pdfColumns = [
  {
    key: "when",
    label: "When",
    width: "14%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [formatDateTime(row.createdAt)],
  },
  {
    key: "recipient",
    label: "Recipient",
    width: "16%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.recipientName || "—"],
  },
  {
    key: "type",
    label: "Type",
    width: "8%",
    fontSize: 9,
    headerFontSize: 9,
    singleLine: true,
    lines: (row) => [recipientTypeLabel(row.recipientType)],
  },
  {
    key: "phone",
    label: "Phone",
    width: "11%",
    fontSize: 9,
    headerFontSize: 9,
    singleLine: true,
    lines: (row) => [row.recipientPhone || "—"],
  },
  {
    key: "message",
    label: "Message",
    width: "28%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.message || "—"],
  },
  {
    key: "segments",
    label: "Segments",
    width: "7%",
    fontSize: 9,
    headerFontSize: 9,
    singleLine: true,
    lines: (row) => [String(row.segments ?? segmentCount(row.message))],
  },
  {
    key: "status",
    label: "Status",
    width: "8%",
    fontSize: 9,
    headerFontSize: 9,
    singleLine: true,
    lines: (row) => [statusLabel(row.status)],
  },
  {
    key: "provider",
    label: "Provider / Error",
    width: "18%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [
      row.errorMessage || row.providerMessage || row.providerStatus || "—",
    ],
  },
];
