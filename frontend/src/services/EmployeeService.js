import ServiceBase from "./ServiceBase";

class EmployeeService extends ServiceBase {
  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/employees`;
  //     const res = await this.axios.get(url);

  //     return res?.data.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(
    emp_id = "",
    full_name = "",
    phone_number = "",
    email = "",
    blood_group = "",
    status = "",
    start = "",
    end = "",
    page = 1
  ) {
    try {
      const encodedBloodGroup = encodeURIComponent(blood_group);
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/employees?emp_id=${emp_id}&full_name=${full_name}&phone_number=${phone_number}&email=${email}&blood_group=${encodedBloodGroup}&status=${status}&startDate=${start}&endDate=${end}&page=${page}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getPaginatedResponse(
    emp_id = "",
    full_name = "",
    phone_number = "",
    email = "",
    blood_group = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    config = {}
  ) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/employees`, {
      ...config,
      params: {
        emp_id,
        full_name,
        phone_number,
        email,
        blood_group,
        status,
        startDate: start,
        endDate: end,
        page,
      },
    });
    const { data, totalCount } = res?.data;
    return { data, totalCount };
  }

  // async getOne(id) {
  //   try {
  //     const url = `${this.baseURL}/api/v1/employees/${id}`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data;
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getOne(id) {
    const empId = Number(id);
    if (!Number.isFinite(empId)) return null; // ✅ NaN/undefined/'' হলে call বন্ধ

    const url = `${this.baseURL}/api/v1/employees/${empId}`;
    const res = await this.axios.get(url);
    return res?.data?.data || null;
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/employees`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/employees/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/employees/${id}`;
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

  async getEmpList() {
    try {
      const url = `${this.baseURL}/api/v1/employees-options`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async employeeOptionsForOutsideMeal() {
    try {
      const url = `${this.baseURL}/api/v1/employees-options-meals`;
      const res = await this.axios.get(url);

      const result = res?.data?.data?.map((item) => ({
        label: `${item?.first_name} ${item?.last_name} (${item?.emp_id}, ${item?.sectorName})`,
        empId: item?.emp_id,
        value: item?.employeeId,
      }));

      return result;
    } catch (err) {
      throw err;
    }
  }

  async getEmpFoundList() {
    try {
      const url = `${this.baseURL}/api/v1/get-emp-options`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default EmployeeService;
