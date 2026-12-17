import { sectorLabelOf } from "../../utils/sectorDisplay.js";

export const text = (input) =>
  input === null || input === undefined || input === "" ? "—" : String(input);
export const deviceName = (row) =>
  text(row.deviceName || row.deviceCode || row.deviceIdentifier);
export const deviceType = (row) =>
  row.deviceType === "zkteco" ? "ZKTeco" : "Smartphone";
export const sectorName = (row) => {
  const label = sectorLabelOf(row);
  return label === "—" ? "Unassigned" : label;
};
export const ownerName = (row) =>
  row.ownerEmployee?.name ||
  (row.deviceType === "zkteco" ? "Shared device" : "Unassigned");
export const userCount = (row) =>
  row.deviceType === "zkteco"
    ? (row.registeredUsers ?? 0)
    : (row.faceCount ?? 0);
export const defaults = () => ({
  search: "",
  sector: "",
  type: "",
  status: "",
  from: "",
  to: "",
});
export const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];
export function filterDevices(rows, filters) {
  const query = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!query ||
        [deviceName(row), row.deviceIdentifier, sectorName(row), ownerName(row)]
          .join(" ")
          .toLowerCase()
          .includes(query)) &&
      (!filters.sector || String(row.sector?.id ?? "") === filters.sector) &&
      (!filters.type ||
        (filters.type === "zkteco"
          ? row.deviceType === "zkteco"
          : row.deviceType !== "zkteco")) &&
      (!filters.status || row.status === filters.status) &&
      (!filters.from ||
        (row.lastSeen && String(row.lastSeen).slice(0, 10) >= filters.from)) &&
      (!filters.to ||
        (row.lastSeen && String(row.lastSeen).slice(0, 10) <= filters.to))
  );
}
export const allowedStatuses = (row) =>
  statusOptions.filter(
    (option) =>
      option.value !== row.status &&
      (option.value === "approved"
        ? row.canApprove
        : option.value === "rejected"
          ? row.canReject
          : false)
  );
export function validateDeviceSector(row, sectorId, options, rows) {
  if (!options.some((option) => String(option.value) === String(sectorId)))
    return "Select a valid sector before approving this device.";
  if (
    row.deviceType === "zkteco" &&
    rows.some(
      (device) =>
        device.id !== row.id &&
        device.deviceType === "zkteco" &&
        device.status === "approved" &&
        String(device.sector?.id) === String(sectorId)
    )
  )
    return "This sector already has an approved ZKTeco machine. Choose another sector.";
  return "";
}
export const detailFields = [
  {
    key: "identifier",
    label: "Identifier",
    value: (row) => text(row.deviceIdentifier),
  },
  { key: "lastSeen", label: "Last seen", value: (row) => text(row.lastSeen) },
  {
    key: "approval",
    label: "Approval requirement",
    value: (row) => text(row.approvalRequirement?.message),
  },
];
export const pdfColumns = [
  {
    key: "device",
    label: "Device / Identifier",
    width: "30%",
    fields: [
      { key: "deviceName", label: "Device name", value: (row) => deviceName(row) },
      { key: "identifier", label: "Identifier", value: (row) => text(row.deviceIdentifier) },
      { key: "deviceType", label: "Device type", value: (row) => deviceType(row) },
    ],
    lines: (row) => [
      deviceName(row),
      text(row.deviceIdentifier),
      deviceType(row),
    ],
  },
  {
    key: "assignment",
    label: "Sector / Owner",
    width: "30%",
    fields: [
      { key: "sector", label: "Sector", value: (row) => sectorName(row) },
      { key: "owner", label: "Owner", value: (row) => ownerName(row) },
    ],
    lines: (row) => [sectorName(row), ownerName(row)],
  },
  {
    key: "activity",
    label: "Activity",
    width: "25%",
    fields: [
      { key: "lastSeen", label: "Last seen", value: (row) => text(row.lastSeen) },
      { key: "requests", label: "Requests", value: (row) => `${row.requestCount ?? 0} requests` },
      { key: "usersFaces", label: "Users / faces", value: (row) => `${userCount(row)} ${row.deviceType === "zkteco" ? "users" : "faces"}` },
    ],
    lines: (row) => [
      text(row.lastSeen),
      `${row.requestCount ?? 0} requests`,
      `${userCount(row)} ${row.deviceType === "zkteco" ? "users" : "faces"}`,
    ],
  },
  {
    key: "status",
    label: "Status",
    width: "15%",
    value: (row) => text(row.status),
  },
];
