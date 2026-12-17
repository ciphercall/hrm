import ServiceBase from "./ServiceBase";

class EmployeeTransferService extends ServiceBase {
  async getPage(
    employeeId = "",
    sectorId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 50,
    config = {}
  ) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/emptransfers`, {
      ...config,
      params: {
        employeeId,
        sectorId,
        status,
        startDate: start,
        endDate: end,
        page,
        limit,
      },
    });
    const body = res?.data || {};
    const rows = Array.isArray(body.data) ? body.data : body.data?.data || [];
    const total = Number(
      body.meta?.total ??
        body.data?.total ??
        body.total ??
        body.totalCount ??
        rows.length
    );
    if (rows.length > limit)
      throw new Error("Transfer API did not apply pagination.");
    return { rows, total };
  }

  async getAll(
    employeeId = "",
    sectorId = "",
    status = "",
    start = "",
    end = "",
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/emptransfers`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          ...config.params,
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
      const url = `${this.baseURL}/api/v1/emptransfers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/emptransfers`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/emptransfers/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/emptransfers/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/empt/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default EmployeeTransferService;
