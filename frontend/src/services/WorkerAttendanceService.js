import ServiceBase from "./ServiceBase";

class WorkerAttendanceService extends ServiceBase {
  // Preserve pagination metadata for the shared directory table.
  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v1/c-w-meal-attendance`,
      { ...config, params }
    );
    return res.data;
  }

  async getAll(
    sectorId = "",
    workerType = "",
    status = "",
    start = "",
    end = "",
    page = 1
  ) {
    try {
      //const url = `${this.baseURL}/api/v1/c-w-meal-attendance`;
      const url = `${this.baseURL}/api/v1/c-w-meal-attendance?sectorId=${
        sectorId || ""
      }&workerType=${workerType || ""}&status=${status || ""}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/c-w-meal-attendance/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/c-w-meal-attendance`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/c-w-meal-attendance/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/c-w-meal-attendance/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/c-w-meal-attendance/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default WorkerAttendanceService;
