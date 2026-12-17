import ServiceBase from "./ServiceBase";

let sectorEmpcountInflight = null;
let sectorEmpcountCache = null;
let sectorEmpcountCacheAt = 0;
const SECTOR_EMPCOUNT_TTL_MS = 15_000;

class DashboardService extends ServiceBase {
  static clearClientCache() {
    sectorEmpcountCache = null;
    sectorEmpcountCacheAt = 0;
    sectorEmpcountInflight = null;
  }

  async getList() {
    try {
      const url = `${this.baseURL}/api/v1/get/useracti_list`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getSectorEmpcount() {
    const now = Date.now();
    if (
      sectorEmpcountCache &&
      now - sectorEmpcountCacheAt < SECTOR_EMPCOUNT_TTL_MS
    ) {
      return sectorEmpcountCache;
    }
    if (sectorEmpcountInflight) {
      return sectorEmpcountInflight;
    }

    sectorEmpcountInflight = (async () => {
      try {
        const url = `${this.baseURL}/api/v1/employee/count`;
        const res = await this.axios.get(url);
        sectorEmpcountCache = res?.data || [];
        sectorEmpcountCacheAt = Date.now();
        return sectorEmpcountCache;
      } finally {
        sectorEmpcountInflight = null;
      }
    })();

    return sectorEmpcountInflight;
  }

  async getAttendanceSummary() {
    try {
      const url = `${this.baseURL}/api/v1/get/attendance`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getBazarDepositSummary() {
    try {
      const url = `${this.baseURL}/api/v1/get/sectorWiseBazarAmount`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getBazarDepositBalance() {
    try {
      const url = `${this.baseURL}/api/v1/bazar-balance`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async cacheClear() {
    try {
      const url = `${this.baseURL}/api/v1/clear`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getNoticeDashboard() {
    try {
      const url = `${this.baseURL}/api/v1/get-notice-dashboard`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}
export default DashboardService;
