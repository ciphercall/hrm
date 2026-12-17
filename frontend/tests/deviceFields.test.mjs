import assert from "node:assert/strict";
import {
  defaults,
  filterDevices,
  allowedStatuses,
  validateDeviceSector,
  userCount,
  deviceName,
  pdfColumns,
} from "../src/pages/attendance-ops/deviceFields.js";
const rows = [
  {
    id: 1,
    deviceType: "zkteco",
    deviceName: "Gate machine",
    deviceIdentifier: "00123",
    sector: { id: 7, name: "Head Office" },
    status: "approved",
    registeredUsers: 0,
    canReject: true,
  },
  {
    id: 2,
    deviceType: "android",
    deviceName: "Phone",
    status: "pending",
    canApprove: true,
    faceCount: 4,
    lastSeen: "2026-10-08 09:00:00",
  },
];
assert.equal(userCount(rows[0]), 0);
assert.equal(userCount(rows[1]), 4);
assert.equal(deviceName({ deviceCode: "Code" }), "Code");
assert.deepEqual(
  allowedStatuses(rows[1]).map((item) => item.value),
  ["approved"]
);
assert.equal(allowedStatuses({ status: "pending" }).length, 0);
assert.equal(filterDevices(rows, { ...defaults(), search: "00123" })[0].id, 1);
assert.equal(
  filterDevices(rows, { ...defaults(), type: "smartphone" })[0].id,
  2
);
assert.equal(
  filterDevices(rows, { ...defaults(), from: "2026-10-08", to: "2026-10-08" })
    .length,
  1
);
const sectors = [
  { value: "7", label: "Head Office" },
  { value: "8", label: "Farm" },
];
assert.match(
  validateDeviceSector({ id: 3, deviceType: "zkteco" }, "7", sectors, rows),
  /already has/
);
assert.equal(
  validateDeviceSector({ id: 1, deviceType: "zkteco" }, "7", sectors, rows),
  ""
);
assert.equal(
  validateDeviceSector({ id: 3, deviceType: "android" }, "7", sectors, rows),
  ""
);
assert.match(
  validateDeviceSector(rows[1], "bad", sectors, rows),
  /valid sector/
);
for (const column of pdfColumns)
  assert.ok(column.lines?.(rows[0]) || column.value?.(rows[0]));
