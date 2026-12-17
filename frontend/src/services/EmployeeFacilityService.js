import ServiceBase from "./ServiceBase";

class EmployeeFacilityService extends ServiceBase {
  // async getAll(sectorId = '', page = 1) {
  //   try {
  //     const url = `${this.baseURL}/api/v1/empfacility?sectorId=${sectorId}&page=${page}`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }
  async getAll(
    sectorId = "",
    employeeId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 50,
    deviceRegistered = false,
    config = {}
  ) {
    try {
      const res = await this.axios.get(`${this.baseURL}/api/v1/empfacility`, {
        ...config,
        params: {
          sectorId,
          employeeId,
          status,
          startDate: start,
          endDate: end,
          page,
          limit,
          ...(deviceRegistered ? { device_registered: 1 } : {}),
        },
      });

      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async count(sectorId = "", employeeId = "", page = 1, limit = 50) {
    try {
      const url = `${this.baseURL}/api/v1/empfacility?sectorId=${sectorId}&employeeId=${employeeId}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      return res?.data?.totalCount;
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/empfacility/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/empfacility`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/empfacility/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/empfacility/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/empf/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFacWithEmpId(empId) {
    try {
      const url = `${this.baseURL}/api/v1/facility-employee?employeeId=${empId}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getEmpOptions(sectorId = "") {
    try {
      const list = await this.getAll(sectorId);
      const empOps = (list?.mergedData ?? []).map((fac) => ({
        label: fac?.employeeName,
        value: fac?.employeeId,
      }));

      return empOps || [];
    } catch (err) {
      throw err;
    }
  }

  async getLeaveEmpList() {
    try {
      const url = `${this.baseURL}/api/v1/get-leave-employee-list`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getEmpCountList() {
    try {
      const url = `${this.baseURL}/api/v1/get-count-employee-list`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
//

async getZoneList() {
  try {
    const url = `${this.baseURL}/api/v1/get-zone-list`;
    const res = await this.axios.get(url);

    return res?.data?.data || [];
  } catch (err) {
    throw err;
  }
}


}

export default EmployeeFacilityService;
