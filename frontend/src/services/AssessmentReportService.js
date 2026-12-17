import ServiceBase from "./ServiceBase";

class AssessmentReportService extends ServiceBase {
  async getQuestionWiseReport(
    {
      reportType = "kpi",
      sectorId = "",
      departmentId = "",
      assessmentId = "",
      employeeId = "",
      assessmentFor = "",
      weeklyOrMonthly = "",
      month = "",
      startDate = "",
      endDate = "",
      status = "",
      serviceBillMinPercentage = 80,
    } = {},
    config = {}
  ) {
    try {
      const params = new URLSearchParams();

      params.append("reportType", reportType);

      if (sectorId) {
        params.append("sectorId", sectorId);
      }

      if (departmentId) {
        params.append("departmentId", departmentId);
      }

      if (assessmentId) {
        params.append("assessmentId", assessmentId);
      }

      if (employeeId) {
        params.append("employeeId", employeeId);
      }

      if (assessmentFor) {
        params.append("assessmentFor", assessmentFor);
      }

      if (weeklyOrMonthly) {
        params.append("weeklyOrMonthly", weeklyOrMonthly);
      }

      if (month) {
        params.append("month", month);
      }

      if (startDate) {
        params.append("startDate", startDate);
      }

      if (endDate) {
        params.append("endDate", endDate);
      }

      if (status) {
        params.append("status", status);
      }
      // ADD THIS
      if (
        serviceBillMinPercentage !== "" &&
        serviceBillMinPercentage !== null &&
        serviceBillMinPercentage !== undefined
      ) {
        params.append("serviceBillMinPercentage", serviceBillMinPercentage);
      }

      const url = `${
        this.baseURL
      }/api/v1/assessment-question-wise-report?${params.toString()}`;

      const res = await this.axios.get(url, config);

      return (
        res?.data?.data || {
          summary: {},
          data: [],
        }
      );
    } catch (err) {
      throw err;
    }
  }
}

export default AssessmentReportService;
