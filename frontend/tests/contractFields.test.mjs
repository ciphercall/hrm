import assert from "node:assert/strict";
import {
  attendanceValue,
  attendancePayload,
  adjustedPayment,
  paymentPayload,
  paymentRows,
  normalizeList,
  mealCount,
  workerName,
  validRange,
} from "../src/pages/contract-workers/contractFields.js";
assert.equal(attendanceValue("1.0_fullpresent"), "1.0");
assert.equal(attendanceValue(1.5), "1.5");
assert.equal(attendanceValue("absent"), "absent");
assert.equal(attendanceValue("0"), "absent");
const attendance = attendancePayload(
  { sectorId: "3", cwDate: "2026-10-08" },
  [
    {
      conWorkerId: 7,
      workAttendance: "0.5_halfpresent",
      breakfast: 0,
      lunch: 1,
      dinner: 0,
      workerType: "construction",
    },
  ],
  true
);
assert.equal(attendance._method, "PATCH");
assert.equal(attendance.details[0].workAttendance, "0.5");
assert.equal(attendance.details[0].breakfast, 0);
assert.equal(attendance.status, "pending");
assert.equal(mealCount(attendance.details[0]), 1);
assert.equal(
  attendancePayload({ sectorId: 3, cwDate: "2026-10-08" }, [
    { workAttendance: "absent" },
  ]).details[0].workAttendance,
  "abs"
);
assert.equal(
  attendancePayload(
    { sectorId: 3, cwDate: "2026-10-08" },
    [{ workAttendance: "absent" }],
    true
  ).details[0].workAttendance,
  "absent"
);
const rows = [
  {
    _key: "a",
    workerType: "cleaning",
    netPayable: 100,
    othersPayable: 2,
    othersReceivable: 0,
    totalPresent: 1,
  },
  {
    _key: "b",
    workerType: "construction",
    worker: "A",
    netPayable: 0,
    othersPayable: "50.5",
    othersReceivable: "70.5",
    totalPresent: 0,
    meal: [1],
    attendance: [2],
  },
];
assert.equal(adjustedPayment(rows[1]), -20);
assert.equal(paymentRows(rows, "construction")[0]._key, "b");
const payload = paymentPayload(
  {
    dateFrom: "2026-10-01",
    dateTo: "2026-10-08",
    sectorIds: [3],
    workerType: "construction",
  },
  rows,
  "2026-10-08"
);
assert.equal(payload.contract_payment_details.length, 1);
assert.equal(payload.contract_payment_details[0].workingDays, 0);
assert.equal(payload.contract_payment_details[0].adjustedPayable, -20);
assert.equal(payload.contract_payment_details[0].meal, null);
assert.equal(payload.contract_payment_details[0].attendance, null);
assert.ok(!("_key" in payload.contract_payment_details[0]));
assert.deepEqual(payload.sectorIds, [3]);
assert.deepEqual(
  normalizeList({ data: rows, meta: { total: "120", per_page: "50" } }).meta,
  { total: 120, limit: 50 }
);
assert.deepEqual(
  normalizeList({ data: { data: rows, total: 2, per_page: 50 } }).data,
  rows
);
assert.equal(
  normalizeList({ data: [], meta: { total: "NaN", per_page: 0 } }).meta,
  null
);
assert.equal(normalizeList({ data: rows }).meta, null);
assert.equal(workerName({ worker: { name: "Ali" } }), "Ali");
assert.equal(workerName({ contractualWorker: { name: "Roy" } }), "Roy");
assert.equal(validRange("2026-10-08", "2026-10-01"), false);
console.log("Contractual attendance, payment and pagination checks passed.");
