import assert from "node:assert/strict";
import {
  defaults,
  filterFaces,
  status,
  text,
  csvRows,
  pdfColumns,
  biometricMethods,
  biometricMethodsLabel,
  canRevokeFingerprint,
  fingerprintCredentialId,
  mergeBiometrics,
} from "../src/pages/attendance-ops/androidFaceFields.js";
const rows = [
  {
    id: 1,
    employee: { id: 7, name: "Jane", emp_id: "emp-007" },
    deviceIdentifier: "device-001",
    zktecoPin: "0007",
    captureCount: 0,
    isPrimary: true,
    registeredAt: "2026-10-08",
  },
  {
    id: 2,
    employee: { id: 8, name: "John" },
    deviceName: "Phone",
    zktecoPin: 0,
    isPrimary: false,
    updatedAt: "2026-10-07",
    status: "revoked",
  },
];
assert.equal(status(rows[0]), "active");
assert.equal(status(rows[1]), "revoked");
assert.equal(status({ isPrimary: "0" }), "inactive");
assert.equal(text(0), "0");
assert.equal(filterFaces(rows, { ...defaults(), search: "0007" })[0].id, 1);
assert.equal(filterFaces(rows, { ...defaults(), status: "revoked" })[0].id, 2);
assert.equal(
  filterFaces(rows, { ...defaults(), device: "device-001" }).length,
  1
);
assert.equal(
  filterFaces(rows, { ...defaults(), from: "2026-10-08", to: "2026-10-08" })
    .length,
  1
);
assert.equal(csvRows(rows)[0]["ZKTeco PIN"], "0007");
assert.equal(csvRows(rows)[0]["Capture count"], 0);
assert.equal(csvRows(rows)[1]["ZKTeco PIN"], 0);
for (const column of pdfColumns)
  assert.ok(column.lines?.(rows[0]) || column.value?.(rows[0]));

// Login methods come from the merged row: the registered-faces list supplies
// face and registered-biometrics supplies the fingerprint credential.
assert.deepEqual(biometricMethods(rows[0]), ["face"]);
assert.equal(biometricMethodsLabel(rows[0]), "Face");
assert.deepEqual(biometricMethods(rows[1]), []);
assert.equal(biometricMethodsLabel(rows[1]), "—");
// a bare `methods` array is not a login-method source on its own
assert.deepEqual(biometricMethods({ methods: ["face", "fingerprint"] }), []);
assert.equal(biometricMethodsLabel({ methods: [] }), "—");

// face only
assert.deepEqual(biometricMethods({ face: { status: "active" } }), ["face"]);
assert.deepEqual(biometricMethods({ face: { status: "revoked" } }), []);
assert.deepEqual(biometricMethods({ face_status: "active" }), ["face"]);
assert.deepEqual(biometricMethods({ faceStatus: "active" }), ["face"]);
assert.deepEqual(biometricMethods({ capture_count: 2, status: "active" }), [
  "face",
]);
// fingerprint only
assert.deepEqual(biometricMethods({ fingerprint: { status: "active" } }), [
  "fingerprint",
]);
assert.deepEqual(biometricMethods({ fingerprint: { status: "revoked" } }), []);
assert.deepEqual(biometricMethods({ fingerprint_status: "active" }), [
  "fingerprint",
]);
assert.deepEqual(biometricMethods({ fingerprintStatus: "active" }), [
  "fingerprint",
]);
// neither face nor fingerprint
assert.deepEqual(biometricMethods({ id: 3, employee: { id: 3 } }), []);
assert.equal(biometricMethodsLabel({ id: 3, employee: { id: 3 } }), "—");
assert.deepEqual(biometricMethods(null), []);
// both, always in face-then-fingerprint order
assert.equal(
  biometricMethodsLabel({
    face: { status: "active" },
    fingerprint: { status: "active" },
  }),
  "Face + Fingerprint"
);
assert.deepEqual(
  biometricMethods({
    face_status: "active",
    fingerprint_status: "active",
  }),
  ["face", "fingerprint"]
);
// an active face survives an inactive fingerprint
assert.deepEqual(
  biometricMethods({
    face: { status: "active" },
    fingerprint: { status: "revoked" },
  }),
  ["face"]
);
// an inactive face survives an active fingerprint
assert.deepEqual(
  biometricMethods({
    face: { status: "revoked" },
    fingerprint: { status: "active" },
  }),
  ["fingerprint"]
);

// CSV and PDF keep the same Login methods column as the table
const bothRow = {
  ...rows[0],
  fingerprint: { status: "active", credential_id: "cred-42" },
};
assert.equal(csvRows([bothRow])[0]["Login methods"], "Face + Fingerprint");
assert.equal(
  pdfColumns
    .find((column) => column.key === "methods")
    .fields[0].value(bothRow),
  "Face + Fingerprint"
);
assert.equal(csvRows([rows[0]])[0]["Login methods"], "Face");

// Revoke is offered only for an active fingerprint entry with a real credential
assert.equal(fingerprintCredentialId({ id: 5 }), null);
assert.equal(fingerprintCredentialId(rows[0]), null);
assert.equal(canRevokeFingerprint(rows[0]), false);
const credential = {
  fingerprint: { status: "active", credential_id: 42 },
};
assert.equal(fingerprintCredentialId(credential), 42);
assert.equal(canRevokeFingerprint(credential), true);
// camelCase fingerprint entry and camelCase / snake_case record credential
assert.equal(
  fingerprintCredentialId({
    fingerprint: { status: "active", credentialId: "cred-9" },
  }),
  "cred-9"
);
assert.equal(
  canRevokeFingerprint({
    fingerprint: { status: "active" },
    credentialId: "cred-9",
  }),
  true
);
assert.equal(
  canRevokeFingerprint({
    fingerprint: { status: "active" },
    credential_id: "cred-9",
  }),
  true
);
assert.equal(
  canRevokeFingerprint({ fingerprint: "active", credential_id: "cred-9" }),
  true
);
// inactive fingerprint, missing credential or face-only offers no revoke
assert.equal(
  canRevokeFingerprint({
    fingerprint: { status: "revoked", credential_id: 42 },
  }),
  false
);
assert.equal(
  canRevokeFingerprint({ fingerprint: { status: "active" } }),
  false
);
assert.equal(
  canRevokeFingerprint({ fingerprint: "revoked", credential_id: 42 }),
  false
);
assert.equal(canRevokeFingerprint({ face: { status: "active" } }), false);

// Biometrics records are matched onto face registry rows by employee
assert.equal(mergeBiometrics(rows, []), rows);
assert.equal(mergeBiometrics(rows, undefined), rows);
assert.deepEqual(mergeBiometrics(null, null), []);
const biometricsRecords = [
  {
    id: 91,
    employee: { id: 7, name: "Jane", emp_id: "emp-007" },
    credentialId: "cred-42",
    deviceIdentifier: "device-001",
    platform: "android",
    status: "active",
    enrolledAt: "2026-10-08",
    lastUsedAt: "2026-10-09",
    methods: ["fingerprint"],
    fingerprint: {
      status: "active",
      credential_id: "cred-42",
      device_identifier: "device-001",
      algorithm: "ISO19794-2",
      enrolled_at: "2026-10-08",
      last_used_at: "2026-10-09",
    },
  },
  // employee 8 has a biometrics record but no fingerprint credential
  { employee: { id: 8, name: "John" }, platform: "android", status: "active" },
];
const merged = mergeBiometrics(rows, biometricsRecords);
assert.equal(biometricMethodsLabel(merged[0]), "Face + Fingerprint");
assert.deepEqual(biometricMethods(merged[0]), ["face", "fingerprint"]);
assert.equal(canRevokeFingerprint(merged[0]), true);
assert.equal(fingerprintCredentialId(merged[0]), "cred-42");
// the biometrics record id is not the revocable credential id
assert.notEqual(fingerprintCredentialId(merged[0]), 91);
// only the fingerprint entry is attached; the rest of the face row is intact
assert.deepEqual(merged[0].fingerprint, biometricsRecords[0].fingerprint);
assert.equal(merged[0].zktecoPin, "0007");
assert.equal(merged[0].captureCount, 0);
assert.equal(merged[0].deviceIdentifier, "device-001");
assert.equal(merged[0].employee.emp_id, "emp-007");
assert.equal(merged[0].biometricCredentialId, "cred-42");
assert.equal("methods" in merged[0], false);
assert.equal(merged[0].face, undefined);
// an existing face entry is preserved and the row stays face-only
const withFace = mergeBiometrics(
  [{ ...rows[0], face: { status: "active", credential_id: 5 } }],
  [
    {
      employee_id: 7,
      fingerprint: { status: "active", credential_id: "cred-42" },
    },
  ]
)[0];
assert.equal(withFace.face.credential_id, 5);
assert.equal(biometricMethodsLabel(withFace), "Face + Fingerprint");
assert.equal(fingerprintCredentialId(withFace), "cred-42");
// a record without a fingerprint credential adds nothing revocable
assert.deepEqual(biometricMethods(merged[1]), []);
assert.equal(biometricMethodsLabel(merged[1]), "—");
assert.equal(merged[1].fingerprint, undefined);
assert.equal(canRevokeFingerprint(merged[1]), false);
// unmatched employees keep their row untouched
assert.equal(
  mergeBiometrics(rows, [
    { employee: { id: 999 }, fingerprint: { status: "active" } },
  ])[0],
  rows[0]
);
// a revoked fingerprint keeps the face method and hides the revoke action
const revokedBiometrics = mergeBiometrics(rows, [
  {
    employee_id: 7,
    fingerprint: { status: "revoked", credential_id: "cred-42" },
  },
])[0];
assert.equal(biometricMethodsLabel(revokedBiometrics), "Face");
assert.equal(canRevokeFingerprint(revokedBiometrics), false);
// employee-code matching accepts snake_case records and camelCase rows
const codeMerged = mergeBiometrics(
  [
    {
      id: 3,
      employee: { emp_id: "emp-007" },
      zktecoPin: "0007",
      status: "active",
    },
  ],
  [
    {
      employee_code: "EMP-007",
      credential_id: "cred-7",
      status: "active",
      fingerprint: { status: "active", credential_id: "cred-7" },
    },
  ]
)[0];
assert.equal(codeMerged.employee.emp_id, "emp-007");
assert.equal(biometricMethodsLabel(codeMerged), "Face + Fingerprint");
assert.equal(fingerprintCredentialId(codeMerged), "cred-7");
assert.equal(codeMerged.biometricCredentialId, "cred-7");
