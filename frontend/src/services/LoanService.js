import ServiceBase from "./ServiceBase";

class LoanService extends ServiceBase {
  async getAll(
    loanId = "",
    employeeId = "",
    loanType = "",
    status = "",
    start = "",
    end = ""
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/loan?loanId=${loanId}&employeeId=${employeeId}&loanType=${loanType}&status=${status}&startDate=${start}&endDate=${end}`;

      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/loan`, {
      ...config,
      params,
    });
    return res?.data;
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/loan/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/loan`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/loan/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/loan/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/lon/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getLoansWithEmployeeId(employeeId) {
    try {
      const url = `${this.baseURL}/api/v1/loans-employee?employeeId=${employeeId}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default LoanService;
