import ServiceBase from "./ServiceBase";

class PunishmentService extends ServiceBase {
  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/punishments`;
  //     const res = await this.axios.get(url);

  //     return res?.data.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(
    employeeId = "",
    status = "",
    start = "",
    end = "",
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/punishments`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          employeeId: employeeId || "",
          status: status || "",
          startDate: start || "",
          endDate: end || "",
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
      const url = `${this.baseURL}/api/v1/punishments/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/punishments`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/punishments/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/punishments/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/pun/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default PunishmentService;
