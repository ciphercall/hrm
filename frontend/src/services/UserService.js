import ServiceBase from "./ServiceBase";

class UserService extends ServiceBase {
  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/user/list`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.users || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  // async getAll001(username, email,employeeId) {
  //   try {
  //     // Modify URL like this
  //     const url = `${this.baseURL}/api/v1/user/list?username=${username || ''}&email=${email || ''}&employeeId=${employeeId || ''}`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(userId, email, employeeId, zoneId) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/user/list?userId=${
        userId || ""
      }&email=${email || ""}&employeeId=${employeeId || ""}&zoneId=${
        zoneId || ""
      }`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/user-single/${id}`;
      const res = await this.axios.get(url);

      console.log(res?.data);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/user/store`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/user/update/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/user/delete/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      // throw new Error('API not implemented!');
      const payload = { status };
      const url = `${this.baseURL}/api/v1/users/status/update/${id}`;
      const res = await this.axios.post(url, payload);
      console.log(res);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async onboardOptions() {
    try {
      const url = `${this.baseURL}/api/v1/onboard-user/options`;
      const res = await this.axios.get(url);

      return res?.data || {};
    } catch (err) {
      throw err;
    }
  }

  async suggestEmail(employeeId) {
    try {
      const url = `${this.baseURL}/api/v1/onboard-user/email-suggestion`;
      const res = await this.axios.get(url, { params: { employeeId } });

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async onboard(payload) {
    try {
      const url = `${this.baseURL}/api/v1/onboard-user`;
      const res = await this.axios.post(url, payload);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async credentials(userId) {
    try {
      const url = `${this.baseURL}/api/v1/onboard-user/${userId}/credentials`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = await this.getAll();
      const optList = list?.map((item) => ({
        value: item?.id,
        label: item?.name,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default UserService;
