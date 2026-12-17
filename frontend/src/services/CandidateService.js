import ServiceBase from "./ServiceBase";

class CandidateService extends ServiceBase {
  // Accept the params in here like this
  async getAll(
    candidateCode = "",
    circularId = "",
    fullName = "",
    phoneNumber = "",
    status = "",
    page = 1,
    limit = 50,
    config = {}
  ) {
    try {
      const url = `${this.baseURL}/api/v1/candidate`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          ...config.params,
          candidateCode,
          circularId,
          fullName,
          phoneNumber,
          status,
          page,
          limit,
        },
      });
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/candidate/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/candidate`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/candidate/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/candidate/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/can/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async selectedCandidate() {
    try {
      const url = `${this.baseURL}/api/v1/selectedcandidate`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getCandidateList() {
    try {
      const url = `${this.baseURL}/api/v1/get-candidate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default CandidateService;
