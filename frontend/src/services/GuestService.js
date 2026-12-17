import ServiceBase from "./ServiceBase";

class GuestService extends ServiceBase {
  async getAll(
    guestId = "",
    guestName = "",
    guestPhoneNumber = "",
    comeFrom = "",
    status = "",
    start = "",
    end = "",
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/guest`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          guestId,
          guestName,
          guestPhoneNumber,
          comeFrom,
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
      const url = `${this.baseURL}/api/v1/guest/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/guest`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/guest/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/guest/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/gst/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getGuestsWithSectorId(sectorId = "", mealDate = "") {
    try {
      const url = `${this.baseURL}/api/v1/guest?sectorId=${sectorId}&mealDate=${mealDate}`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default GuestService;
