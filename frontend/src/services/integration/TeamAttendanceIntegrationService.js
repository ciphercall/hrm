import { erpAxios } from "../ServiceBase";

/**
 * Team attendance grid.
 *
 * HRM backend is the primary source for `GET /api/v1/team-attendance-details`
 * — the same endpoint the ZKTeco BFF proxies, with the same envelope. The
 * ZKTeco overlay is fetched through HRM's same-origin proxy
 * (`/api/v1/team-attendance-details-zkteco`), which calls the ZKTeco BFF
 * server-to-server: the browser can't reach attendance.ciphercall.dev (CORS preflight
 * is rejected in production) and no queue/scheduler runs the ZKTeco->HRM
 * mirror on Plesk. The overlay stays best-effort: any failure returns the HRM
 * grid as-is, with no production .env change and no jobs/queues.
 */
class TeamAttendanceIntegrationService {

  /**
   * One HRM team-grid request. Throws (axios shape: error.response.data) on
   * HTTP failure so the page banner shows the HRM server message.
   */
  async fetchHrmTeam(query, config = {}) {
    const res = await erpAxios.get("/api/v1/team-attendance-details", {
      params: query,
      signal: config.signal,
    });
    return res?.data;
  }

  /**
   * Best-effort ZKTeco overlay for the same query, proxied server-side by
   * HRM so the browser never makes a cross-origin call to attendance.ciphercall.dev.
   * Returns null on any failure — callers must treat null as "HRM grid only".
   */
  async fetchOverlay(query, config = {}) {
    try {
      const res = await erpAxios.get("/api/v1/team-attendance-details-zkteco", {
        params: { ...query },
        signal: config.signal,
      });
      return res?.data?.data ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Overlay employees carry the HRM rows plus ZKTeco-merged punches. Prefer
   * overlay rows for employees present on both sides (they are HRM rows with
   * local punches merged in), keep overlay-only placeholders, and keep HRM
   * meta unless the overlay extends the page with new employees.
   */
  mergeOverlay(hrmData, overlayData, perPage) {
    const hrmEmployees = hrmData?.employees ?? [];
    if (!overlayData?.employees?.length) {
      return {
        employees: hrmEmployees,
        meta: hrmData?.meta ?? {
          total: hrmEmployees.length,
          page: 1,
          per_page: perPage,
          last_page: 1,
        },
      };
    }

    const overlayById = new Map(
      overlayData.employees.map((row) => [Number(row.employeeId), row])
    );
    const employees = hrmEmployees.map(
      (row) => overlayById.get(Number(row.employeeId)) ?? row
    );

    for (const row of overlayData.employees) {
      if (!employees.some((e) => Number(e.employeeId) === Number(row.employeeId))) {
        employees.push(row);
      }
    }

    const meta = { ...(hrmData?.meta ?? {}) };
    if (employees.length !== hrmEmployees.length) {
      meta.total = Math.max(Number(meta.total ?? 0), employees.length);
      meta.last_page = Math.max(
        1,
        Math.ceil(employees.length / (Number(meta.per_page) || perPage || 100))
      );
    }

    return { employees, meta };
  }

  buildQuery(params) {
    const {
      startDate,
      endDate,
      sectorId,
      employeeIds,
      officeStart,
      toleranceMinutes,
      page = 1,
      perPage = 100,
    } = params;

    const query = {
      start_date: startDate,
      end_date: endDate,
      page,
      per_page: perPage,
    };

    if (sectorId != null && sectorId !== "") {
      query.sector_id = sectorId;
    }
    if (officeStart != null && officeStart !== "") {
      query.office_start = String(officeStart).trim();
    }
    if (toleranceMinutes != null && toleranceMinutes !== "") {
      query.tolerance_minutes = toleranceMinutes;
    }
    if (employeeIds?.length) {
      query.employee_ids = employeeIds;
    }

    return { query, perPage };
  }

  /**
   * @param {{
   *   startDate: string,
   *   endDate: string,
   *   sectorId?: number|null,
   *   employeeIds?: number[],
   *   officeStart?: string,
   *   toleranceMinutes?: number,
   *   page?: number,
   *   perPage?: number,
   * }} params
   */
  async fetchTeam(params, config = {}) {
    const { query, perPage } = this.buildQuery(params);

    const hrmPayload = await this.fetchHrmTeam(query, config);
    const hrmData = hrmPayload?.data ?? hrmPayload;

    if (config.signal?.aborted) {
      return {
        employees: hrmData?.employees ?? [],
        meta: hrmData?.meta ?? {
          total: 0,
          page: 1,
          per_page: perPage,
          last_page: 1,
        },
      };
    }

    const overlayData = await this.fetchOverlay(query, config);
    return this.mergeOverlay(hrmData, overlayData, perPage);
  }

  /**
   * Single-employee detail via the team grid (one row + dailyRows).
   * @param {{ employeeId: number, startDate: string, endDate: string, sectorId?: number|null }} params
   */
  async fetchSingle(params, config = {}) {
    const { employeeId, startDate, endDate, sectorId } = params;
    const team = await this.fetchTeam(
      {
        startDate,
        endDate,
        sectorId,
        employeeIds: [employeeId],
        page: 1,
        perPage: 1,
      },
      config
    );

    const employee = team.employees?.[0];
    if (!employee) {
      return { rows: [], totals: {} };
    }

    return {
      rows: employee.dailyRows ?? [],
      totals: employee.summary ?? {},
      employee,
    };
  }
}

export default TeamAttendanceIntegrationService;
