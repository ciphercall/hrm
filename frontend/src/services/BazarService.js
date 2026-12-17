import dayjs from "dayjs";
import ServiceBase from "./ServiceBase";
import DashboardService from "./DashboardService";

class BazarService extends ServiceBase {
  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/bazar`, {
      ...config,
      params,
    });
    return res.data;
  }

  async getAll(
    bId = "",
    sectorId = "",
    totalAmount = "",
    status = "",
    start = "",
    end = ""
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/bazar?bId=${bId}&sectorId=${sectorId}&totalAmount=${totalAmount}&status=${status}&startDate=${start}&endDate=${end}`;

      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getPaginatedResponse(
    bId = "",
    sectorId = "",
    totalAmount = "",
    status = "",
    start = "",
    end = "",
    page = 1
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/bazar?bId=${bId}&sectorId=${sectorId}&totalAmount=${totalAmount}&status=${status}&startDate=${start}&endDate=${end}&page=${page}`;

      const res = await this.axios.get(url);
      const { data, totalCount } = res?.data;
      return { data, totalCount };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/bazar/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/bazar`;
      const res = await this.axios.post(url, payload);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/bazar/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/bazar/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/baz/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getBazarCosts(month = dayjs().format("YYYY-MM"), config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/bazar-cost?month=${month}`;
      const res = await this.axios.get(url, config);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getBazarBalanceBySector(sectorId) {
    if (!sectorId) return;
    try {
      const list = await new DashboardService().getBazarDepositBalance();
      const balance = list?.find(
        (item) => parseInt(item?.sectorId) === parseInt(sectorId)
      );

      return balance?.balance || 0;
    } catch (err) {
      throw err;
    }
  }

  getMonthlyTotal(i, bazList, temp, sector) {
    if (!sector) return "N/A";

    const curr = bazList[i];
    if (curr?.status !== "approved") return 0;
    if (i === 0) {
      temp.temp = Number(bazList[i]?.totalAmount);
      return bazList[i]?.totalAmount;
    }

    const prev = bazList[i - 1];

    const currMonth = dayjs(curr.bDate).month();
    const prevMonth = dayjs(prev.bDate).month();

    if (currMonth === prevMonth) {
      const res = Number(curr?.totalAmount) + Number(temp?.temp);
      temp.temp += Number(curr?.totalAmount);
      return res;
    } else {
      temp.temp = Number(curr?.totalAmount);
      return Number(curr.totalAmount);
    }
  }
}

export default BazarService;
