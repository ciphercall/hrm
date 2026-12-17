import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
let source = await readFile(
  new URL("../src/services/AttendanceService.js", import.meta.url),
  "utf8"
);
source = source
  .replace(
    /import dayjs from ["']dayjs["'];/,
    `import dayjs from '${import.meta.resolve("dayjs")}';`
  )
  .replace(
    /import isBetween from ["']dayjs\/plugin\/isBetween["'];/,
    "const isBetween=()=>{};"
  )
  .replace(
    /import HolidayService from ["']\.\/HolidayService["'];/,
    "class HolidayService {}"
  )
  .replace(
    /import ServiceBase from ["']\.\/ServiceBase["'];/,
    "class ServiceBase {}"
  )
  .replace(
    /import SectorService from ["']\.\/SectorService["'];/,
    "class SectorService {}"
  );
const { default: Service } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);
test("tracking requests keep the selected employee, sector, range and cancellation", async () => {
  const service = new Service(),
    signal = new AbortController().signal;
  service.baseURL = "https://example.test";
  service.axios = {
    get: async (url, config) => {
      assert.equal(
        url,
        "https://example.test/api/v1/employee-track-attendance"
      );
      assert.equal(config.signal, signal);
      assert.deepEqual(config.params, {
        from: "2026-09-01",
        to: "2026-10-01",
        employeeId: "8",
        sectorId: "1",
      });
      return { data: { data: [{ attendanceId: 10, attType: "Present" }] } };
    },
  };
  assert.deepEqual(
    await service.getEmployeeTrack("1", "8", "2026-09-01", "2026-10-01", {
      signal,
    }),
    [{ attendanceId: 10, attType: "Present" }]
  );
});
test("employee count requests preserve optional start date and cancellation", async () => {
  const service = new Service(),
    signal = new AbortController().signal;
  service.baseURL = "https://example.test";
  service.axios = {
    get: async (url, config) => {
      assert.equal(url, "https://example.test/api/v1/attendance-summary");
      assert.equal(config.signal, signal);
      assert.deepEqual(config.params, {
        employee_id: "8",
        start_date: "",
        end_date: "2026-10-07",
      });
      return { data: { data: { 8: { employeeName: "Employee" } } } };
    },
  };
  assert.deepEqual(
    await service.getAttSummery(
      { employeeId: "8", start_date: "", end_date: "2026-10-07" },
      { signal }
    ),
    { 8: { employeeName: "Employee" } }
  );
});
test("attendance server pagination sends filters, limit and cancellation signal", async () => {
  const service = new Service(),
    signal = new AbortController().signal;
  service.baseURL = "https://example.test";
  service.axios = {
    get: async (url, config) => {
      assert.equal(url, "https://example.test/api/v1/attendance");
      assert.equal(config.signal, signal);
      assert.deepEqual(config.params, {
        startDate: "2026-10-01",
        endDate: "2026-10-07",
        shiftId: "7",
        sectorId: "2",
        page: 2,
        limit: 30,
      });
      return { data: { data: [{ id: 31 }], totalCount: 65 } };
    },
  };
  assert.deepEqual(
    await service.getPaginatedResponse(
      "2026-10-01",
      "2026-10-07",
      "7",
      "2",
      2,
      30,
      { signal }
    ),
    { data: [{ id: 31 }], totalCount: 65 }
  );
});
test("attendance update preserves method, approval and recalculates attendance totals", async () => {
  const service = new Service();
  service.baseURL = "https://example.test";
  const attendance = [
    { employeeId: 1, attendanceType: "Leave" },
    { employeeId: 2, attendanceType: "Absent" },
    { employeeId: 3, attendanceType: "Present" },
  ];
  service.axios = {
    post: async (url, payload) => {
      assert.equal(url, "https://example.test/api/v1/attendance/9");
      assert.equal(payload._method, "PUT");
      assert.equal(payload.sectorId, 2);
      assert.equal(payload.shiftId, 7);
      assert.equal(payload.status, "approved");
      assert.equal(payload.appBy, "Reviewer");
      assert.equal(payload.leaveCount, 1);
      assert.equal(payload.absentCount, 1);
      assert.equal(payload.presentCount, 1);
      assert.equal(payload.holidayCount, 0);
      assert.deepEqual(payload.attendance, attendance);
      return { data: { success: true } };
    },
  };
  await service.update(
    9,
    {
      sector: { id: 2 },
      shift: { id: 7 },
      status: "approved",
      appBy: "Reviewer",
    },
    attendance
  );
});
test("attendance entry posts to the supported create endpoint and recalculates totals", async () => {
  const service = new Service();
  service.baseURL = "https://example.test";
  const attendance = [
    {
      employeeId: 1,
      empId: "emp-1",
      empName: "A",
      attendanceType: "Present",
      inTime: "09:00",
      outTime: "18:00",
    },
    { employeeId: 2, attendanceType: "Absent" },
    { employeeId: 3, attendanceType: "Leave" },
  ];
  service.axios = {
    post: async (url, payload, config) => {
      assert.equal(url, "https://example.test/api/v1/attendance");
      assert.equal(config, service.multipartConfig);
      assert.equal(payload.date, "2026-10-08");
      assert.equal(payload.sectorId, 5);
      assert.equal(payload.shiftId, 14);
      assert.equal(payload.presentCount, 1);
      assert.equal(payload.absentCount, 1);
      assert.equal(payload.leaveCount, 1);
      assert.equal(payload.holidayCount, 0);
      assert.equal(payload.attendance[1].meditation, false);
      assert.equal(payload.attendance[1].inTime, "");
      return { data: { data: { id: 12, status: "pending" } } };
    },
  };
  assert.deepEqual(await service.upsert("2026-10-08", 5, 14, attendance), {
    id: 12,
    status: "pending",
  });
});
test("attendance batch lookup scopes the day and prefers the matching sector and shift", async () => {
  const service = new Service();
  service.baseURL = "https://example.test";
  service.axios = {
    get: async (url, config) => {
      assert.equal(url, "https://example.test/api/v1/attendance");
      assert.deepEqual(config.params, {
        startDate: "2026-10-08",
        endDate: "2026-10-08",
        sectorId: "5",
        shiftId: "14",
        page: 1,
      });
      return {
        data: {
          data: [
            {
              id: 11,
              sector: { id: 6 },
              shift: { id: 14 },
              date: "2026-10-08",
              attendance: [],
            },
            {
              id: 12,
              sector: { id: 5 },
              shift: { id: 14 },
              date: "2026-10-08",
              status: "pending",
              attendance: [{ employeeId: 1, inTime: "09:00" }],
            },
          ],
        },
      };
    },
  };
  const batch = await service.getBatchFor("2026-10-08", "5", "14");
  assert.equal(batch.id, 12);
  assert.equal(batch.status, "pending");
  assert.equal(batch.attendance[0].inTime, "09:00");
});
test("attendance batch lookup returns null when the day has no batch", async () => {
  const service = new Service();
  service.baseURL = "https://example.test";
  service.axios = {
    get: async () => ({ data: { message: "No attendance found", data: [] } }),
  };
  assert.equal(await service.getBatchFor("2026-10-08", "5", "14"), null);
});
