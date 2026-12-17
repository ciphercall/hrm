import ServiceBase from "./ServiceBase";

class SMSSendService extends ServiceBase {
  async getMeta(config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/sms-send/meta`;
      const res = await this.axios.get(url, config);
      return res?.data?.data || {};
    } catch (err) {
      throw err;
    }
  }

  async getRecipients(params = {}, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/sms-send/recipients`;
      const res = await this.axios.get(url, { ...config, params });
      return res?.data || { data: [], meta: {} };
    } catch (err) {
      throw err;
    }
  }

  async getHistory(params = {}, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/sms-send`;
      const res = await this.axios.get(url, { ...config, params });
      return res?.data || { data: [], meta: {}, summary: {} };
    } catch (err) {
      throw err;
    }
  }

  async send(payload) {
    try {
      const url = `${this.baseURL}/api/v1/sms-send`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async sync(type = "all") {
    try {
      const url = `${this.baseURL}/api/v1/sms-send/sync`;
      const res = await this.axios.post(url, { type });
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async retry(id) {
    try {
      const url = `${this.baseURL}/api/v1/sms-send/${id}/retry`;
      const res = await this.axios.post(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default SMSSendService;
