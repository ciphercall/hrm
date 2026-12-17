import ServiceBase from "./ServiceBase";

class IncrementService extends ServiceBase {
  async getAll(
    employeeId = "",
    sectorId = "",
    status = "",
    start = "",
    end = "",
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/increment`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          employeeId,
          sectorId,
          status,
          startDate: start,
          endDate: end,
        },
      });
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/increment/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/increment`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/increment/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/increment/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/inc/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  //
  async getEligibleEmployees(
    {
      sectorId = "all",
      month = "",
      year = "",
      duration = "",
      lastCount = "",
      per_page = 100,
      page = 1,
      status = "approved",
    } = {},
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/increments/eligible-employees`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          sectorId: sectorId || "all",
          month,
          year,
          duration,
          lastCount,
          per_page,
          page,
          status: status || "approved",
        },
      });
      return res?.data || {};
    } catch (err) {
      throw err;
    }
  }
}

export default IncrementService;
