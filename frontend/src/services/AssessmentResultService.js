import dayjs from "dayjs";
import EmployeeFacilityService from "./EmployeeFacilityService";
import ServiceBase from "./ServiceBase";

class AssessmentResultService extends ServiceBase {
  // async getAll00() {
  //   try {
  //     // Modify URL like this
  //     const url = `${this.baseURL}/api/v1/assesmentResult`;
  //     const res = await this.axios.get(url);
  //     // console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(
    sectorId = "",
    departmentId = "",
    assessmentId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 50
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/assesmentResult?sectorId=${sectorId}&departmentId=${departmentId}&assessmentId=${assessmentId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      // console.log(res);
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/assesmentResult`, {
      ...config,
      params,
    });
    return res?.data;
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/assesmentResult/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/assesmentResult`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/assesmentResult/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/assesmentResult/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const url = `${this.baseURL}/api/v1/assessment-result-status-update/${id}`;

      const payload = { status };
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
        label: item?.name,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }

  async empOptions(sectorId, empType) {
    try {
      const empData = await new EmployeeFacilityService().getEmpOptions(
        sectorId
      );
      return empData;
    } catch (err) {
      throw err;
    }
  }

  init(facs = [], questions = [], empType = "") {
    try {
      const workerDesignations = ["worker", "supervisor", "senior supervisor"];

      const filteredEmployees = facs.filter((fac) => {
        const condition =
          empType?.toLowerCase() === "worker"
            ? workerDesignations.includes(fac?.designation?.name?.toLowerCase())
            : !workerDesignations.includes(
                fac?.designation?.name?.toLowerCase()
              );

        return condition;
      });

      const empQuestions = filteredEmployees.map((fac) => {
        const temp = {
          Employee: `${fac.employeeName}`,
          employeeId: fac?.employeeId,
        };

        let tempTotal = 0;

        questions.forEach((ques, index) => {
          let randMark = Math.floor(Math.random() * 10) + 1;
          temp[`Q${index + 1}`] = 0;
        });

        temp["Total"] = tempTotal;

        return temp;
      });

      return empQuestions;
    } catch (err) {
      console.log(err);
      return [];
    }
  }

  async getLeaderBoard(sectorId, month = dayjs().format("YYYY-MM"), short = 0) {
    try {
      const url = `${this.baseURL}/api/v1/assessment-result-leaderboard?sectorId=${sectorId}&short=${short}&month=${month}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default AssessmentResultService;
