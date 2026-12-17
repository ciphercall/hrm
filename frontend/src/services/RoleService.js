import ServiceBase from "./ServiceBase";

class RoleService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v1/get_roles`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/single_role/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data[0];
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/add/role`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/update_role/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/delete_role/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      throw new Error("Not implemented");
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = await this.getAll();
      const optList = list?.map((item) => ({
        value: item?.roleId,
        label: item?.roleName,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default RoleService;
