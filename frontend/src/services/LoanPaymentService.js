import ServiceBase from "./ServiceBase";

class LoanPaymentService extends ServiceBase {
  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/get/pay-loan`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }
  async getAll(
    employeeId = "",
    loanId = "",
    status = "",
    start = "",
    end = ""
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/get/pay-loan?employeeId=${
        employeeId || ""
      }&loanId=${loanId || ""}&status=${status || ""}&startDate=${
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
    const res = await this.axios.get(`${this.baseURL}/api/v1/get/pay-loan`, {
      ...config,
      params,
    });
    return res?.data;
  }
  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/pay-loan/show/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/pay-loan/store`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/pay-loan/update/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/pay-loan/delete/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/pay-loan/update-status/${id}`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getPaymentWithLoanId(loanId) {
    try {
      const url = `${this.baseURL}/api/v1/loan-payments-loan-id?loanId=${loanId}`;
      const res = await this.axios.get(url);

      return res?.data?.data || null;
    } catch (err) {
      throw err;
    }
  }
}

export default LoanPaymentService;
