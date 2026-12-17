import ServiceBase from "./ServiceBase";

/**
 * Attendance history report (HRM backend).
 * One request returns punches + locations, leaves, the derived manual-edit trail and absences
 * for a set of employees over a date range.
 */
class AttendanceHistoryService extends ServiceBase {
  /**
   * @param {{
   *   start_date: string,
   *   end_date: string,
   *   sector_id?: number|null,
   *   employee_ids?: number[]|string,
   *   absence_mode?: "explicit"|"with_gaps",
   *   punch_source?: string,
   *   edit_kind?: "all"|"request"|"direct",
   *   leave_type_id?: number|string,
   *   leave_status?: string,
   *   office_start?: string,
   *   tolerance_minutes?: number,
   *   page?: number,
   *   per_page?: number,
   * }} params
   */
  async getReport(params, config = {}) {
    const query = {
      ...params,
      employee_ids: Array.isArray(params.employee_ids)
        ? params.employee_ids.join(",")
        : params.employee_ids,
    };

    const res = await this.axios.get(
      `${this.baseURL}/api/v1/attendance-history-report`,
      { params: query, ...config }
    );

    return res?.data?.data || null;
  }
}

export default AttendanceHistoryService;
