import ServiceBase from "./ServiceBase";

class NewLeaveLedgerService extends ServiceBase {
  async getAll(
    employeeId = "",
    newLeaveYearId = "",
    newLeaveTypeId = "",
    from = "",
    to = "",
    page = 1,
    limit = 10
  ) {
    try {
      const url = `${
        this.baseURL
      }/api/v1/new-leave-ledgers?employeeId=${employeeId}&newLeaveYearId=${
        newLeaveYearId || ""
      }&newLeaveTypeId=${newLeaveTypeId}&startDate=${from}&endDate=${to}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);

      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const url = `${this.baseURL}/api/v1/new-leave-ledgers`;
    const res = await this.axios.get(url, { ...config, params });

    return {
      data: res?.data?.data || [],
      meta: res?.data?.meta || {
        total: 0,
        current_page: 1,
        last_page: 1,
        per_page: params?.limit || 50,
      },
    };
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-ledgers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-ledgers`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-ledgers/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-ledgers/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default NewLeaveLedgerService;
