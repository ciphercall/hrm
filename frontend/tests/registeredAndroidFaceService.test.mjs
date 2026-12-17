import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
let request;
let posted;
const signal = new AbortController().signal;
class Base {
  constructor() {
    this.baseURL = "https://erp.example";
    this.axios = {
      get: async (url, config) => {
        request = { url, config };
        return { data: { data: [{ id: 1, zktecoPin: "0007" }] } };
      },
      post: async (url, body, config) => {
        posted = { url, body, config };
        return { data: { success: true } };
      },
    };
  }
}
const source =
  readFileSync(
    new URL("../src/services/RegisteredAndroidFaceService.js", import.meta.url),
    "utf8"
  )
    .replace(/import ServiceBase[^;]+;/, "")
    .replace("export default class", "class") +
  "; RegisteredAndroidFaceService";
const Service = runInNewContext(source, { ServiceBase: Base });
const service = new Service();
const rows = await service.list({ signal });
assert.equal(rows[0].zktecoPin, "0007");
assert.equal(
  request.url,
  "https://erp.example/api/v1/attendance-devices/registered-faces"
);
assert.equal(request.config.params.limit, 200);
assert.equal(request.config.signal, signal);
service.axios.get = async () => ({ data: {} });
await assert.rejects(() => service.list(), /Invalid Android/);

// registered-biometrics list request
const record = {
  id: 91,
  employee: { id: 7, name: "Jane", emp_id: "emp-007" },
  credentialId: "cred-42",
  deviceIdentifier: "device-001",
  platform: "android",
  status: "active",
  enrolledAt: "2026-10-08",
  lastUsedAt: "2026-10-09",
  methods: ["fingerprint"],
  fingerprint: { status: "active", credential_id: "cred-42" },
};
service.axios.get = async (url, config) => {
  request = { url, config };
  return { data: { success: true, records: [record] } };
};
const biometrics = await service.getRegisteredBiometrics({ signal });
assert.equal(biometrics[0].employee.id, 7);
assert.deepEqual(biometrics[0], record);
assert.equal(
  request.url,
  "https://erp.example/api/v1/attendance-devices/registered-biometrics"
);
assert.equal(request.config.signal, signal);

// tolerant payload shapes: a plain data array and a nested data.records list
service.axios.get = async () => ({ data: { data: [{ employee_id: 8 }] } });
assert.equal((await service.getRegisteredBiometrics())[0].employee_id, 8);
service.axios.get = async () => ({
  data: { data: { records: [{ employee_id: 9 }] } },
});
assert.equal((await service.getRegisteredBiometrics())[0].employee_id, 9);
service.axios.get = async () => ({ data: { success: false } });
await assert.rejects(
  () => service.getRegisteredBiometrics(),
  /Invalid registered biometrics/
);

// revoke request keeps the reason and the credential id in the path
assert.deepEqual(await service.revokeBiometric(12, "Lost phone"), {
  success: true,
});
assert.equal(
  posted.url,
  "https://erp.example/api/v1/attendance-devices/registered-biometrics/12/revoke"
);
assert.equal(posted.body.reason, "Lost phone");
await service.revokeBiometric(12);
assert.equal(posted.body.reason, "");
service.axios.post = async () => ({ data: undefined });
const empty = await service.revokeBiometric(12, "No payload");
assert.equal(Object.keys(empty).length, 0);
