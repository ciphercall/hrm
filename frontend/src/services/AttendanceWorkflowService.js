import ServiceBase from "./ServiceBase";

/**
 * HRM backend supervisor-assignment workflow only.
 * Attendance requests/devices and ZKTeco APIs use src/services/integration/*.
 */
class AttendanceWorkflowService extends ServiceBase {
  async getSupervisorAssignments(params = {}, config = {}) {
    const url = new URL(
      `${this.baseURL}/api/v1/attendance-supervisor-assignments`
    );
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    });

    const res = await this.axios.get(url.toString(), config);
    return res?.data || { data: [], meta: {} };
  }

  async createSupervisorAssignment(payload) {
    const res = await this.axios.post(
      `${this.baseURL}/api/v1/attendance-supervisor-assignments`,
      payload
    );
    return res?.data;
  }

  async updateSupervisorAssignment(id, payload) {
    const res = await this.axios.put(
      `${this.baseURL}/api/v1/attendance-supervisor-assignments/${id}`,
      payload
    );
    return res?.data;
  }

  async deleteSupervisorAssignment(id) {
    const res = await this.axios.delete(
      `${this.baseURL}/api/v1/attendance-supervisor-assignments/${id}`
    );
    return res?.data;
  }

  async getSupervisorOptions(params = {}, config = {}) {
    const url = new URL(
      `${this.baseURL}/api/v1/attendance-supervisor-assignments/options/list`
    );
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    });

    const res = await this.axios.get(url.toString(), config);
    return res?.data || { data: [] };
  }
}

export default AttendanceWorkflowService;
