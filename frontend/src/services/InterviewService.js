import ServiceBase from "./ServiceBase";

class InterviewService extends ServiceBase {
  async getAll(
    interviewId = "",
    candidateCode = "",
    designationId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 50,
    config = {}
  ) {
    try {
      const res = await this.axios.get(`${this.baseURL}/api/v1/interview`, {
        ...config,
        params: {
          interviewId,
          candidateCode,
          designationId,
          status,
          startDate: start,
          endDate: end,
          page,
          limit,
        },
      });
      // console.log(res);
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/interview/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/interview`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/interview/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/interview/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/int/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getSelectedCandidates() {
    try {
      const url = `${this.baseURL}/api/v1/interview?status=approved`;
      const res = await this.axios.get(url);

      const options = res?.data?.data?.map((int) => ({
        value: int?.candidate?.id,
        label: `${int?.candidate?.firstName} ${int?.candidate?.lastName} (${int?.candidate?.candidateCode})`,
      }));

      return options;
    } catch (err) {
      console.log(err);
    }
  }
}

export default InterviewService;
