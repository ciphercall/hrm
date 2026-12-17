import ServiceBase from "./ServiceBase";

class PayrollService extends ServiceBase {
  async getAll(
    employeeId = "",
    sectorId = "",
    serviceBill = "",
    status = "",
    page = 1,
    limit = 50,
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/payroll`;
      const res = await this.axios.get(url, {
        ...config,
        params: { employeeId, sectorId, serviceBill, status, page, limit },
      });
      // console.log(res);
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/payroll/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/payroll`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/payroll/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/payroll/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/pay/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async generatePayroll(month, sectorId) {
    try {
      const url = `${this.baseURL}/api/v1/payroll-generate?sectorId=${sectorId}&month=${month}`;
      const res = await this.axios.post(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async makeDBEntries(payload) {
    try {
      const url = `${this.baseURL}/api/v1/make-db-entries`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      console.log("ok test" + payload);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getPayrollSummaryGrouped00(sectorId = "", month = "") {
    try {
      const url = `${this.baseURL}/api/v1/payroll-summary-grouped?sectorId=${
        sectorId || ""
      }&month=${month || ""}`;
      const res = await this.axios.get(url);
      console.log(res);

      return res?.data?.data;
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  async getPayrollSummaryGrouped(
    sectorId = "",
    month = "",
    year = "",
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/payroll-summary-grouped`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          sectorId: sectorId || "",
          month: month || "",
          year: year || "",
        },
      });
      return res?.data?.data ?? [];
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  async getPayrollsWith(month = "", sectorId = "", config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/get-payrolls-with`;
      const res = await this.axios.get(url, {
        ...config,
        params: { month, sectorId },
      });

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async updatePayrolls(payload) {
    try {
      const url = `${this.baseURL}/api/v1/update-payrolls`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async updatePayrollsStatus(status, month, sectorId) {
    try {
      const url = `${this.baseURL}/api/v1/approve-payroll?status=${status}&month=${month}&sectorId=${sectorId}`;
      const res = await this.axios.post(url, {}, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  /// single & multiple sector filter
  async getBankListPayrolls(
    sectorId = [],
    month = "",
    paymentMethod = "",
    config = {}
  ) {
    try {
      const params = new URLSearchParams();

      // sector IDs multiple values
      sectorId.forEach((id) => params.append("sectorId[]", id));

      if (month) params.append("month", month);
      if (paymentMethod) params.append("paymentMethod", paymentMethod);

      const url = `${
        this.baseURL
      }/api/v1/get-bank-payrolls?${params.toString()}`;
      const res = await this.axios.get(url, config);
      return res?.data?.data || [];
    } catch (err) {
      console.error("Error fetching payrolls:", err);
      throw err;
    }
  }
}

export default PayrollService;
