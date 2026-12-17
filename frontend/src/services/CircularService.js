import ServiceBase from "./ServiceBase";

class CircularService extends ServiceBase {
  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/circulars`;
  //     const res = await this.axios.get(url);

  //     return res?.data.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }
  async getAll(
    cId = "",
    departmentId = "",
    cName = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 50
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/circulars?cId=${cId}&cName=${cName}&departmentId=${departmentId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      // console.log(res);
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/circulars/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/circulars`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/circulars/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/circulars/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/cir/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async options() {
    const pageSize = 100;
    const circulars = new Map();
    let page = 1;
    let total = Infinity;

    while (circulars.size < total && page <= 100) {
      const result = await this.getAll("", "", "", "", "", "", page, pageSize);
      const source = result?.mergedData;
      const rows = Array.isArray(source)
        ? source
        : Array.isArray(source?.data)
          ? source.data
          : [];

      const reportedTotal = Number(result?.total);
      if (Number.isFinite(reportedTotal)) total = reportedTotal;
      rows.forEach((item) => {
        if (item?.id != null) circulars.set(String(item.id), item);
      });

      if (!rows.length || rows.length < pageSize) break;
      page += 1;
    }

    return Array.from(circulars.values()).map((item) => ({
      value: String(item.id),
      label:
        item.cName || item.circularName || item.name || `Circular #${item.id}`,
    }));
  }
}

export default CircularService;
