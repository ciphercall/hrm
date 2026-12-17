import ServiceBase from "./ServiceBase";

class NewLeavePolicyService extends ServiceBase {
  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/new-leave-policies`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(params = {}) {
    const url = `${this.baseURL}/api/v1/new-leave-policies`;
    const res = await this.axios.get(url, { params });
    return res?.data?.data || [];
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-policies/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-policies`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-policies/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/new-leave-policies/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/new-leave-policies/${id}/status`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default NewLeavePolicyService;
