import ServiceBase from "./ServiceBase";

class WorkerPaymentService extends ServiceBase {
  async getAll(page = 1) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-payment-ledger`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-payment-ledger/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-payment-ledger`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-payment-ledger/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-payment-ledger/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/contractual-payment-ledger/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async generatePayment(dateFrom, dateTo, workerType, payload) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-payment-generate?dateFrom=${dateFrom}&dateTo=${dateTo}&workerType=${workerType}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default WorkerPaymentService;
