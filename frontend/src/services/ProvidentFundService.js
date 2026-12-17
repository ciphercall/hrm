import ServiceBase from "./ServiceBase";

class ProvidentFundService extends ServiceBase {
  async getAll(
    employeeId = "",
    pfAmountTotal = "",
    status = "",
    start = "",
    end = "",
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/providentfunds`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          employeeId,
          pfAmountTotal,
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
      const url = `${this.baseURL}/api/v1/providentfunds/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/providentfunds`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/providentfunds/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/providentfunds/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/pvf/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  sum(data) {
    return (
      Number(data?.pfAmountTotal) +
      Number(data?.pfInterestTotal) +
      Number(data?.openingBalance) +
      Number(data?.openingBalanceInterest)
    );
  }

  async getInfoWithEmployee(employeeId, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/providentfunds-employee?employeeId=${employeeId}`;
      const res = await this.axios.get(url, config);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async withdraw(payload) {
    try {
      const url = `${this.baseURL}/api/v1/providentfunds-withdraw`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async closeProvidentFundCycle(payload) {
    try {
      const url = `${this.baseURL}/api/v1/close-provident-funds`;
      const res = await this.axios.post(url, payload);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getClosingRange() {
    try {
      const url = `${this.baseURL}/api/v1/provident-fund-closing-range`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default ProvidentFundService;
