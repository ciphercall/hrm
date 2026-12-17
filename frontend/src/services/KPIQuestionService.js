import ServiceBase from "./ServiceBase";

class KPIQuestionService extends ServiceBase {
  async getAll0000() {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/kpi-questions/list`;
      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAll(
    department = "",
    question = "",
    kpiOrPerformanceQue = "",
    questionFor = ""
  ) {
    try {
      const url = `${this.baseURL}/api/v1/kpi-questions/list?department=${
        department || ""
      }&question=${encodeURIComponent(
        question || ""
      )}&kpiOrPerformanceQue=${encodeURIComponent(
        kpiOrPerformanceQue || ""
      )}&questionFor=${questionFor || ""}`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v1/kpi-questions/list`,
      { ...config, params }
    );
    return res?.data;
  }
  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/kpi-questions/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/kpi-questions`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/update/kpi-questions/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/delete/kpi-question/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/emp/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = await this.getAll();
      const optList = list?.map((item) => ({
        value: item?.id,
        label: `${item?.first_name} ${item?.last_name} - ${item?.emp_id}`,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default KPIQuestionService;
