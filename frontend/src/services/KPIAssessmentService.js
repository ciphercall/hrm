import ServiceBase from "./ServiceBase";

class KPIAssessmentService extends ServiceBase {
  async getAll0000(sectorId = "") {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/kpiAssesment`;
      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAll(
    name = "",
    sectorId = "",
    departmentId = "",
    month = "",
    assessmentFor = "",
    weeklyOrMonthly = "",
    status = "",
    totalMark = ""
  ) {
    try {
      const url = `${
        this.baseURL
      }/api/v1/kpiAssesment?name=${encodeURIComponent(name || "")}&sectorId=${
        sectorId || ""
      }&departmentId=${departmentId || ""}&month=${encodeURIComponent(
        month || ""
      )}&assessmentFor=${assessmentFor || ""}&weeklyOrMonthly=${
        weeklyOrMonthly || ""
      }&status=${status || ""}&totalMark=${totalMark || ""}`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/kpiAssesment`, {
      ...config,
      params,
    });
    return res?.data;
  }
  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/kpiAssesment/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/kpiAssesment`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/kpiAssesment/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/kpiAssesment/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/kpiAssesment/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async options(sectorId) {
    try {
      const list = await this.getAll(sectorId);
      const optList = list?.map((item) => ({
        value: item?.id,
        label: item?.month,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default KPIAssessmentService;
