import TeamAttendanceIntegrationService from "./integration/TeamAttendanceIntegrationService";

/**
 * Team / single employee attendance details.
 * Device attendance merges are applied by zkteco BFF; ERP supplies HRM grid data.
 */
class SingleEmployeeAttendanceDetailsService {
  constructor() {
    this.integration = new TeamAttendanceIntegrationService();
  }

  /**
   * @param {{ employeeId: number, startDate: string, endDate: string, sectorId?: number|null }} params
   */
  async fetch(params, config = {}) {
    return this.integration.fetchSingle(params, config);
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
    return this.integration.fetchTeam(params, config);
  }

  /**
   * Fetch every page (max 500 rows per request) and concatenate employees.
   */
  async fetchTeamAllPages(params, config = {}) {
    const chunk = 500;
    const first = await this.fetchTeam(
      { ...params, page: 1, perPage: chunk },
      config
    );
    const lastPage = Math.max(1, first.meta?.last_page ?? 1);
    const total = first.meta?.total ?? 0;
    let employees = [...(first.employees ?? [])];

    for (let p = 2; p <= lastPage; p += 1) {
      const next = await this.fetchTeam(
        { ...params, page: p, perPage: chunk },
        config
      );
      employees = employees.concat(next.employees ?? []);
    }

    return {
      employees,
      meta: {
        total,
        loaded_count: employees.length,
        pages_fetched: lastPage,
      },
    };
  }
}

export default SingleEmployeeAttendanceDetailsService;
