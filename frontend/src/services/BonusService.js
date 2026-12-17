import ServiceBase from "./ServiceBase";

class BonusService extends ServiceBase {
  async getAll(
    employeeId = "",
    sectorId = "",
    bonus_category = "",
    bonus_type = "",
    status = "",
    start = "",
    end = ""
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/bonus?employeeId=${
        employeeId || ""
      }&sectorId=${
        sectorId || ""
      }&bonus_category=${bonus_category}&bonus_type=${bonus_type}&status=${
        status || ""
      }&startDate=${start || ""}&endDate=${end || ""}`;

      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async populateEmployeesForBonus(params, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/populate-employees-for-bonus`;
      const res = await this.axios.get(url, { ...config, params });
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async storeOrUpdateBonus(payload) {
    try {
      const url = `${this.baseURL}/api/v1/store-or-update-bonus`;
      const res = await this.axios.post(url, payload, {
        headers: {
          "Content-Type": "application/json", // Ensure the correct content type
        },
      });
      return res?.data?.message; // Adjust based on the actual API response
    } catch (err) {
      throw err.response?.data || err;
    }
  }

  async getBonusSummaryGrouped() {
    try {
      const url = `${this.baseURL}/api/v1/bonus-summary-grouped`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data;
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  async getBonusSumView(bonus_date = "", sectorId = "") {
    try {
      const url = `${this.baseURL}/api/v1/bonus-sum-view?bonus_date=${bonus_date}&sectorId=${sectorId}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getBonusList() {
    try {
      const url = `${this.baseURL}/api/v1/bonuses`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getBonusDetails(id) {
    try {
      const url = `${this.baseURL}/api/v1/bonuses/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data || null;
    } catch (err) {
      throw err;
    }
  }

  async updateBonusStatus(status, bonus_date, sectorId) {
    try {
      const url = `${this.baseURL}/api/v1/approve-bonus?status=${status}&bonus_date=${bonus_date}&sectorId=${sectorId}`;
      const res = await this.axios.post(url, {}, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/bonus/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async deleteBonusSum(bonus_date = "", sectorId = "") {
    try {
      const url = `${this.baseURL}/api/v1/delete-bonus-sum?bonus_date=${bonus_date}&sectorId=${sectorId}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      console.error("Error deleting bonus summaries:", err);
      throw err;
    }
  }
}

export default BonusService;
