import dayjs from "dayjs";
import ServiceBase from "./ServiceBase";

class BazarDepositService extends ServiceBase {
  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/bazardeposit`, {
      ...config,
      params,
    });
    return res.data;
  }

  async getAll(
    bazarDepositId = "",
    departmentId = "",
    sectorId = "",
    depType = "",
    status = "",
    start = "",
    end = ""
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/bazardeposit?bazarDepositId=${
        bazarDepositId || ""
      }&departmentId=${departmentId || ""}&sectorId=${sectorId || ""}&depType=${
        depType || ""
      }&status=${status || ""}&startDate=${start || ""}&endDate=${end || ""}`;

      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/bazardeposit/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/bazardeposit`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/bazardeposit/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/bazardeposit/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/bdp/status/update/${id}`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  getMonthlyTotal(i, depList, temp, sector) {
    if (!sector) return "N/A";

    const curr = depList[i];
    if (curr?.status !== "approved") return 0;
    if (i === 0) {
      temp.temp = Number(depList[i]?.dAmount);
      return depList[i]?.dAmount;
    }

    const prev = depList[i - 1];

    const currMonth = dayjs(curr.depDate).month();
    const prevMonth = dayjs(prev.depDate).month();

    if (currMonth === prevMonth) {
      const res = Number(curr?.dAmount) + Number(temp?.temp);
      temp.temp += Number(curr?.dAmount);
      return res;
    } else {
      temp.temp = Number(curr?.dAmount);
      return Number(curr.dAmount);
    }
  }
}

export default BazarDepositService;
