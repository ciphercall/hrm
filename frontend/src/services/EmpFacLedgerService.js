import ServiceBase from "./ServiceBase";

class EmpFacLedgerService extends ServiceBase {
  async getAll(employeeId = "", start = "", end = "", config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/employeefacilityledgers`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          employeeId: employeeId || "",
          startDate: start || "",
          endDate: end || "",
        },
      });
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/employeefacilityledgers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default EmpFacLedgerService;
