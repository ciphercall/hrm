export const text = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
export const employeeName = (row) => row.employee?.name || "Unknown employee";
export const deviceName = (row) =>
  row.deviceName || row.deviceIdentifier || "Android Attendance App";
export const deviceKey = (row) =>
  String(row.deviceIdentifier || row.deviceName || "Android Attendance App");
export const registeredAt = (row) => row.registeredAt || row.updatedAt || "";
export const primary = (row) =>
  row.isPrimary === true || row.isPrimary === 1 || row.isPrimary === "1";
export const status = (row) =>
  row.status || (primary(row) ? "active" : "inactive");
const BIOMETRIC_METHODS = ["face", "fingerprint"];
const BIOMETRIC_METHOD_LABELS = { face: "Face", fingerprint: "Fingerprint" };
const INACTIVE_BIOMETRIC_STATUS = [
  "revoked",
  "inactive",
  "disabled",
  "expired",
  "pending",
  "rejected",
  "failed",
];
const biometricActive = (entry) => {
  if (!entry) return false;
  if (typeof entry !== "object")
    return !INACTIVE_BIOMETRIC_STATUS.includes(
      String(entry).trim().toLowerCase()
    );
  if (entry.active === false || entry.active === 0) return false;
  return !INACTIVE_BIOMETRIC_STATUS.includes(
    String(entry.status ?? entry.state ?? "")
      .trim()
      .toLowerCase()
  );
};
// First value that is actually present, so snake_case and camelCase payloads
// resolve to the same field.
const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null);
// Fields only the registered-faces registry returns; a row carrying one of them
// is a face registration even before a biometrics record is merged onto it.
const FACE_REGISTRY_KEYS = [
  "captureCount",
  "capture_count",
  "zktecoPin",
  "zkteco_pin",
  "isPrimary",
  "is_primary",
  "registeredAt",
  "registered_at",
];
// Face registration behind a row: the merged entry when the API returns one,
// otherwise the registered-faces row itself (that list only holds faces).
export const faceEntry = (row) => {
  if (!row || typeof row !== "object") return null;
  const declared = firstDefined(
    row.face,
    row.faceRegistration,
    row.face_registration
  );
  if (declared !== undefined) return declared;
  const onlyStatus = firstDefined(row.face_status, row.faceStatus);
  if (onlyStatus !== undefined) return { status: onlyStatus };
  if (FACE_REGISTRY_KEYS.some((key) => row[key] !== undefined)) return row;
  return null;
};
// Mobile fingerprint credential merged onto the row by mergeBiometrics.
export const fingerprintEntry = (row) => {
  if (!row || typeof row !== "object") return null;
  const declared = firstDefined(
    row.fingerprint,
    row.fingerprintEntry,
    row.fingerprint_entry
  );
  if (declared !== undefined) return declared;
  const onlyStatus = firstDefined(
    row.fingerprint_status,
    row.fingerprintStatus
  );
  return onlyStatus === undefined ? null : { status: onlyStatus };
};
// Login methods (face / fingerprint) an employee can use on the registered
// device, derived from the merged row instead of a declared methods array.
export function biometricMethods(row) {
  const entries = { face: faceEntry(row), fingerprint: fingerprintEntry(row) };
  return BIOMETRIC_METHODS.filter((method) => biometricActive(entries[method]));
}
// Cell text for the Login methods column.
export function biometricMethodsLabel(row) {
  const labels = biometricMethods(row).map(
    (method) => BIOMETRIC_METHOD_LABELS[method]
  );
  return labels.length ? labels.join(" + ") : "—";
}
// Credential used by the revoke endpoint; neither the biometrics record id nor
// a face registration id is a credential id.
export function fingerprintCredentialId(row) {
  const fingerprint = fingerprintEntry(row);
  const entryCredential =
    fingerprint && typeof fingerprint === "object"
      ? firstDefined(fingerprint.credential_id, fingerprint.credentialId)
      : undefined;
  const value = firstDefined(
    entryCredential,
    row?.fingerprint_credential_id,
    row?.fingerprintCredentialId,
    row?.biometric_credential_id,
    row?.biometricCredentialId,
    row?.credential_id,
    row?.credentialId
  );
  return value === undefined ? null : value;
}
// Revoke is offered only for an active fingerprint entry with a real credential.
export function canRevokeFingerprint(row) {
  return (
    biometricActive(fingerprintEntry(row)) &&
    fingerprintCredentialId(row) != null
  );
}
const biometricKey = (value) =>
  value === null || value === undefined ? "" : String(value).trim();
// Joins the registered-biometrics records onto the face registry rows by
// employee. The faces list stays the source for face; the record only adds the
// mobile fingerprint credential, so unrelated row fields are left intact.
export function mergeBiometrics(rows, records) {
  const list = Array.isArray(rows) ? rows : [];
  const entries = (Array.isArray(records) ? records : []).filter(Boolean);
  if (!entries.length) return list;
  const byEmployeeId = new Map();
  const byEmployeeCode = new Map();
  entries.forEach((record) => {
    const id = biometricKey(
      record.employee_id ?? record.employeeId ?? record.employee?.id
    );
    const code = biometricKey(
      record.employee_code ??
        record.emp_id ??
        record.empId ??
        record.employee?.emp_id ??
        record.employee?.empId
    ).toLowerCase();
    if (id) byEmployeeId.set(id, record);
    if (code) byEmployeeCode.set(code, record);
  });
  return list.map((row) => {
    const id = biometricKey(
      row?.employee?.id ?? row?.employee_id ?? row?.employeeId
    );
    const code = biometricKey(
      row?.employee?.emp_id ?? row?.employee?.empId ?? row?.emp_id ?? row?.empId
    ).toLowerCase();
    const record = byEmployeeId.get(id) || byEmployeeCode.get(code) || null;
    if (!record) return row;
    const fingerprint = firstDefined(
      record.fingerprint,
      record.fingerprintEntry,
      record.fingerprint_entry
    );
    const credentialId = firstDefined(
      record.credential_id,
      record.credentialId
    );
    return {
      ...row,
      ...(fingerprint === undefined ? {} : { fingerprint }),
      ...(credentialId === undefined
        ? {}
        : { credentialId, biometricCredentialId: credentialId }),
    };
  });
}
export const defaults = () => ({
  search: "",
  device: "",
  status: "",
  from: "",
  to: "",
});
export const statusOptions = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "revoked", label: "Revoked" },
];
export const employeeLabel = (row) =>
  `${employeeName(row)} · ${text(row.employee?.emp_id)} · ID ${text(row.employee?.id)}`;
export function filterFaces(rows, filters) {
  const query = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!query ||
        [
          employeeName(row),
          row.employee?.id,
          row.employee?.emp_id,
          row.zktecoPin,
          deviceName(row),
          row.deviceIdentifier,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)) &&
      (!filters.device || deviceKey(row) === filters.device) &&
      (!filters.status || status(row) === filters.status) &&
      (!filters.from ||
        (registeredAt(row) &&
          registeredAt(row).slice(0, 10) >= filters.from)) &&
      (!filters.to ||
        (registeredAt(row) && registeredAt(row).slice(0, 10) <= filters.to))
  );
}
export const detailFields = [
  {
    key: "model",
    label: "Employee model ID",
    value: (row) => text(row.employee?.id),
  },
  {
    key: "identifier",
    label: "Device identifier",
    value: (row) => text(row.deviceIdentifier),
  },
  { key: "pin", label: "ZKTeco PIN", value: (row) => text(row.zktecoPin) },
  {
    key: "methods",
    label: "Login methods",
    value: (row) => biometricMethodsLabel(row),
  },
  { key: "updated", label: "Updated at", value: (row) => text(row.updatedAt) },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "22%",
    fields: [
      { key: "employeeName", label: "Name", value: (row) => employeeName(row) },
      { key: "employeeCode", label: "Employee code", value: (row) => text(row.employee?.emp_id) },
      { key: "modelId", label: "Model ID", value: (row) => `Model ID: ${text(row.employee?.id)}` },
    ],
    lines: (row) => [
      employeeName(row),
      text(row.employee?.emp_id),
      `Model ID: ${text(row.employee?.id)}`,
    ],
  },
  {
    key: "device",
    label: "Device / PIN",
    width: "22%",
    fields: [
      { key: "deviceName", label: "Device", value: (row) => deviceName(row) },
      { key: "identifier", label: "Device identifier", value: (row) => text(row.deviceIdentifier) },
      { key: "pin", label: "PIN", value: (row) => `PIN: ${text(row.zktecoPin)}` },
    ],
    lines: (row) => [
      deviceName(row),
      text(row.deviceIdentifier),
      `PIN: ${text(row.zktecoPin)}`,
    ],
  },
  {
    key: "registration",
    label: "Registration",
    width: "14%",
    fields: [
      { key: "registeredAt", label: "Registered at", value: (row) => text(registeredAt(row)) },
      { key: "captures", label: "Captures", value: (row) => `${row.captureCount ?? 0} captures` },
    ],
    lines: (row) => [
      text(registeredAt(row)),
      `${row.captureCount ?? 0} captures`,
    ],
  },
  {
    key: "methods",
    label: "Login methods",
    width: "14%",
    fields: [
      { key: "methods", label: "Login methods", value: (row) => biometricMethodsLabel(row) },
    ],
    lines: (row) => [biometricMethodsLabel(row)],
  },
  {
    key: "updated",
    label: "Updated at",
    width: "14%",
    value: (row) => text(row.updatedAt),
  },
  { key: "status", label: "Status", width: "14%", value: status },
].map((column) => ({
  paddingHorizontal: 5,
  paddingVertical: 4,
  ...column,
}));
export const csvRows = (rows) =>
  rows.map((row) => ({
    "Registration ID": row.id,
    Employee: employeeName(row),
    "Employee model ID": row.employee?.id,
    "Employee code": row.employee?.emp_id,
    Device: deviceName(row),
    "Device identifier": row.deviceIdentifier,
    "ZKTeco PIN": row.zktecoPin ?? "",
    "Login methods": biometricMethodsLabel(row),
    "Capture count": row.captureCount ?? 0,
    "Registered at": registeredAt(row),
    "Updated at": row.updatedAt,
    Status: status(row),
  }));
