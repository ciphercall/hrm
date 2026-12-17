import ServiceBase from "./ServiceBase";

class NewLeaveAdjustmentService extends ServiceBase {
  async getAll(
    employeeId = "",
    newLeaveYearId = "",
    newLeaveTypeId = "",
    status = "",
    fromDate = "",
    toDate = "",
    page = 1,
    limit = 10
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/new-leave-adjustments?employeeId=${
        employeeId || ""
      }&newLeaveYearId=${newLeaveYearId || ""}&newLeaveTypeId=${
        newLeaveTypeId || ""
      }&status=${
        status || ""
      }&fromDate=${fromDate}&toDate=${toDate}&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const response = await this.axios.get(
      `${this.baseURL}/api/v1/new-leave-adjustments`,
      { ...config, params }
    );
    return {
      data: response?.data?.data || [],
      meta: response?.data?.meta || {},
    };
  }

  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v1/new-leave-adjustments`,
      { ...config, params }
    );
    return { data: res?.data?.data || [], meta: res?.data?.meta || {} };
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-adjustments/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-adjustments`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-adjustments/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-adjustments/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/new-leave-adjustments/${id}/status`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async bulkStatus(status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/new-leave-adjustments/bulk-status`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default NewLeaveAdjustmentService;
