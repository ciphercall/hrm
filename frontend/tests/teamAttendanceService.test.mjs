import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
let calls = [];
const signal = new AbortController().signal;
const source = readFileSync(
  new URL(
    "../src/services/SingleEmployeeAttendanceDetailsService.js",
    import.meta.url
  ),
  "utf8"
)
  .replace(/import TeamAttendanceIntegrationService[^;]+;/, "")
  .replace(
    "export default SingleEmployeeAttendanceDetailsService;",
    "SingleEmployeeAttendanceDetailsService;"
  );
class Integration {
  async fetchTeam(params, config) {
    calls.push({ params, config });
    return {
      employees: [{ employeeId: params.page }],
      meta: { last_page: 2, total: 2 },
    };
  }
  async fetchSingle(params, config) {
    calls.push({ params, config });
    return { rows: [] };
  }
}
const Service = runInNewContext(source, {
  TeamAttendanceIntegrationService: Integration,
});
const service = new Service();
const data = await service.fetchTeamAllPages(
  { startDate: "2026-10-01", endDate: "2026-10-08" },
  { signal }
);
assert.equal(data.employees.length, 2);
assert.equal(calls[0].params.perPage, 500);
assert.equal(calls[1].params.page, 2);
assert.equal(calls[0].config.signal, signal);
assert.equal(calls[1].config.signal, signal);
const integrationSource = readFileSync(
  new URL(
    "../src/services/integration/TeamAttendanceIntegrationService.js",
    import.meta.url
  ),
  "utf8"
)
  .replace(/import[^;]+;\n?/g, "")
  .replace(
    "export default TeamAttendanceIntegrationService;",
    "TeamAttendanceIntegrationService;"
  );

let hrmRequest;
let overlayRequest;
let hrmBehavior = async () => ({
  data: {
    employees: [
      {
        employeeId: 123,
        dailyRows: [{ date: "2026-10-01", inTime: null, attendanceType: "absent" }],
      },
    ],
    meta: { total: 1, page: 2, per_page: 50, last_page: 1 },
  },
});
let overlayBehavior = async () => ({
  data: {
    message: "Success!",
    data: {
      employees: [
        {
          employeeId: 123,
          dailyRows: [{ date: "2026-10-01", inTime: "2026-10-01 09:00:00", attendanceType: "present" }],
        },
        { employeeId: 999, dailyRows: [] },
      ],
      meta: { total: 2, page: 2, per_page: 50, last_page: 1 },
    },
  },
});
const IntegrationService = runInNewContext(integrationSource, {
  erpAxios: {
    get: async (url, config) => {
      if (url.includes("/team-attendance-details-zkteco")) {
        overlayRequest = [url, config];
        return overlayBehavior(url, config);
      }
      hrmRequest = [url, config];
      return hrmBehavior(url, config);
    },
  },
});
const teamParams = {
  startDate: "2026-10-01",
  endDate: "2026-10-08",
  sectorId: "7",
  employeeIds: ["123"],
  officeStart: "09:00",
  toleranceMinutes: 0,
  page: 2,
  perPage: 50,
};

// HRM is hit first with the same query shape; the overlay is proxied through
// HRM's same-origin endpoint and enriches on top.
const merged = await new IntegrationService().fetchTeam(teamParams, { signal });
assert.equal(hrmRequest[0], "/api/v1/team-attendance-details");
assert.equal(hrmRequest[1].params.employee_ids[0], "123");
assert.equal(hrmRequest[1].params.tolerance_minutes, 0);
assert.equal(hrmRequest[1].params.per_page, 50);
assert.equal(hrmRequest[1].signal, signal);
assert.equal(overlayRequest[0], "/api/v1/team-attendance-details-zkteco");
assert.equal(overlayRequest[1].params.employee_ids[0], "123");
assert.equal(overlayRequest[1].signal, signal);
assert.equal(merged.employees.length, 2);
assert.equal(merged.employees[0].dailyRows[0].attendanceType, "present");
assert.equal(merged.employees[1].employeeId, 999);

// Overlay failure (CORS reject / host down) must not break the page: HRM rows win.
overlayBehavior = async () => {
  throw new TypeError("Failed to fetch");
};
const hrmOnly = await new IntegrationService().fetchTeam(teamParams, { signal });
assert.equal(hrmOnly.employees.length, 1);
assert.equal(hrmOnly.employees[0].dailyRows[0].attendanceType, "absent");
assert.equal(hrmOnly.meta.total, 1);

// HRM failure surfaces verbatim (axios shape) — overlay is never reached.
overlayBehavior = async () => {
  throw new Error("overlay must not be called when HRM fails");
};
hrmBehavior = async () => {
  const error = new Error("Request failed with status code 500");
  error.response = { data: { message: "HRM team grid exploded" }, status: 500 };
  throw error;
};
await assert.rejects(
  () => new IntegrationService().fetchTeam(teamParams, { signal }),
  /HRM team grid exploded|Request failed/
);

// errorText: a rejected fetch (no HTTP response) must explain reachability
// instead of echoing the browser's bare "Failed to fetch"; a server body
// still wins verbatim.
const errorSource = readFileSync(
  new URL(
    "../src/pages/attendance/SingleEmployeeAttendanceDetails/hooks/teamAttendanceRequest.js",
    import.meta.url
  ),
  "utf8"
).replace("export const errorText", "const errorText");
const errorText = runInNewContext(`${errorSource}\nerrorText;`, { TypeError });
assert.match(errorText(new TypeError("Failed to fetch")), /Cannot reach the attendance service/);
assert.equal(
  errorText({
    response: { data: { message: "ERP proxy request failed." }, status: 502 },
    message: "Request failed (502)",
  }),
  "ERP proxy request failed."
);
assert.equal(
  errorText({
    response: { data: { errors: { start_date: ["The start date field is required."] } } },
  }),
  "The start date field is required."
);
