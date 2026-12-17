import ServiceBase from "./ServiceBase";

class MessDepositService extends ServiceBase {
  async getAll(
    messDepositId = "",
    employeeId = "",
    departmentId = "",
    sectorId = "",
    status = "",
    start = "",
    end = ""
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/messdeposit?messDepositId=${
        messDepositId || ""
      }&employeeId=${employeeId || ""}&departmentId=${
        departmentId || ""
      }&sectorId=${sectorId || ""}&status=${status || ""}&startDate=${
        start || ""
      }&endDate=${end || ""}`;

      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/messdeposit`, {
      ...config,
      params,
    });
    return res?.data;
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/messdeposit/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/messdeposit`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/messdeposit/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/messdeposit/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/mdp/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatusesBulk(statusUpdates = []) {
    try {
      // Demo bulk route; replace this path when the final API endpoint is provided.
      const url = `${this.baseURL}/api/v1/mdp/status/bulk-update`;
      const res = await this.axios.post(url, statusUpdates);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getWithEmployeeId(employeeId = "") {
    try {
      if (!employeeId) return null;

      const url = `${this.baseURL}/api/v1/mess-deposit-employee?employeeId=${employeeId}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default MessDepositService;
