import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import AssessmentReportService from "@/services/AssessmentReportService";
import SectorService from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import KPIAssessmentService from "@/services/KPIAssessmentService";

// Filter state, supplement options, report loading ও service bill calculation সামলাই।
export default function useAssessmentReportData(reportType) {
  const [sectors, setSectors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [assessments, setAssessments] = useState([]);

  // ==========================================================
  // Filters
  // ==========================================================

  const [sector, setSector] = useState(null);
  const [department, setDepartment] = useState(null);
  const [assessment, setAssessment] = useState(null);

  const [assessmentFor, setAssessmentFor] = useState("");
  const [weeklyOrMonthly, setWeeklyOrMonthly] = useState("");
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState("");

  // Service Bill Minimum Percentage
  const [serviceBillMinPercentage, setServiceBillMinPercentage] = useState(80);

  const [startDate, setStartDate] = useState(
    dayjs().subtract(1, "year").format("YYYY-MM-DD")
  );

  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));

  // ==========================================================
  // Report
  // ==========================================================

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  // ==========================================================
  // Question Modal
  // ==========================================================

  const [questionModalOpen, setQuestionModalOpen] = useState(false);

  const [selectedQuestionGroup, setSelectedQuestionGroup] = useState(null);

  // ==========================================================
  // Assessment For Options
  // ==========================================================

  const assessmentForOptions =
    reportType === "performance"
      ? [
          {
            label: "Performance Officer",
            value: "Performance Officer",
          },
          {
            label: "Performance Worker",
            value: "Performance Worker",
          },
          {
            label: "Performance Supervisor",
            value: "Performance Supervisor",
          },
        ]
      : [
          {
            label: "Officer",
            value: "Officer",
          },
          {
            label: "Worker",
            value: "Worker",
          },
          {
            label: "Supervisor",
            value: "Supervisor",
          },
        ];

  // ==========================================================
  // Load Supplements
  // ==========================================================

  async function getSupplements() {
    try {
      const [sectorData, departmentData, assessmentData] = await Promise.all([
        new SectorService().options(),
        new DepartmentService().getAll(),
        new KPIAssessmentService().getAll(),
      ]);

      setSectors(sectorData || []);

      setDepartments(
        (departmentData || []).map((item) => ({
          label: item?.name,
          value: item?.id,
        }))
      );

      setAssessments(assessmentData || []);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  // ==========================================================
  // Assessment Dropdown Filter
  // ==========================================================

  const assessmentOptions = useMemo(() => {
    return (assessments || [])
      .filter((item) => {
        const itemType = String(item?.assessmentFor || "")
          .trim()
          .toLowerCase();

        const isPerformance = itemType.startsWith("performance");

        // Performance Report
        if (reportType === "performance" && !isPerformance) {
          return false;
        }

        // KPI Report
        if (reportType === "kpi" && isPerformance) {
          return false;
        }

        // Sector
        if (
          sector?.value &&
          Number(item?.sector?.id) !== Number(sector.value)
        ) {
          return false;
        }

        // Department
        if (
          department?.value &&
          Number(item?.department?.id) !== Number(department.value)
        ) {
          return false;
        }

        // Assessment For
        if (
          assessmentFor &&
          itemType !== String(assessmentFor).trim().toLowerCase()
        ) {
          return false;
        }

        // Weekly / Monthly
        if (
          weeklyOrMonthly &&
          String(item?.weeklyOrMonthly || "")
            .trim()
            .toLowerCase() !== String(weeklyOrMonthly).trim().toLowerCase()
        ) {
          return false;
        }

        return true;
      })
      .map((item) => ({
        label: `${item?.name} - ${item?.month}`,
        value: item?.id,
      }));
  }, [
    assessments,
    reportType,
    sector,
    department,
    assessmentFor,
    weeklyOrMonthly,
  ]);

  // ==========================================================
  // Search Report
  // ==========================================================

  async function handleSearch() {
    setLoading(true);

    try {
      const data = await new AssessmentReportService().getQuestionWiseReport({
        reportType,

        sectorId: sector?.value || "",

        departmentId: department?.value || "",

        assessmentId: assessment?.value || "",

        assessmentFor,

        weeklyOrMonthly,

        month,

        startDate,

        endDate,

        status,
        // ADD
        serviceBillMinPercentage:
          serviceBillMinPercentage === "" ? 80 : serviceBillMinPercentage,
      });

      setReport(data);
    } catch (err) {
      console.log(err);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // Reset
  // ==========================================================

  function handleReset() {
    setSector(null);
    setDepartment(null);
    setAssessment(null);

    setAssessmentFor("");
    setWeeklyOrMonthly("");
    setStatus("");
    setMonth("");

    setServiceBillMinPercentage(80);

    setStartDate(dayjs().subtract(1, "year").format("YYYY-MM-DD"));

    setEndDate(dayjs().format("YYYY-MM-DD"));

    setReport(null);

    setQuestionModalOpen(false);
    setSelectedQuestionGroup(null);
  }

  // ==========================================================
  // Question Modal
  // ==========================================================

  function openQuestionDetails(group) {
    setSelectedQuestionGroup(group);
    setQuestionModalOpen(true);
  }

  function closeQuestionDetails() {
    setQuestionModalOpen(false);
    setSelectedQuestionGroup(null);
  }

  // ==========================================================
  // Format Money
  // ==========================================================

  function formatMoney(value) {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return value;
    }

    return number.toLocaleString("en-BD", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }

  // ==========================================================
  // Format Percentage
  // ==========================================================

  function formatPercentage(value) {
    return `${Number(value || 0).toFixed(2)}%`;
  }

  // ==========================================================
  // MONTHLY EMPLOYEE PERFORMANCE
  // Service Bill Eligibility Calculation
  // ==========================================================

  const monthlyEmployeePerformance = useMemo(() => {
    const employeeMap = {};

    (report?.data || []).forEach((group) => {
      // Same month's all assessments will be combined
      const monthKey = group?.date ? dayjs(group.date).format("YYYY-MM") : "";

      (group?.employees || []).forEach((employee) => {
        const employeeId = employee?.employeeId;

        if (!employeeId) return;

        const key = `${monthKey}-${employeeId}`;

        if (!employeeMap[key]) {
          employeeMap[key] = {
            employeeId,
            month: monthKey,
            obtainedMark: 0,
            totalMark: 0,
          };
        }

        employeeMap[key].obtainedMark += Number(employee?.obtainedMark) || 0;

        employeeMap[key].totalMark += Number(employee?.totalMark) || 0;
      });
    });

    Object.keys(employeeMap).forEach((key) => {
      const item = employeeMap[key];

      item.percentage =
        item.totalMark > 0 ? (item.obtainedMark / item.totalMark) * 100 : 0;
    });

    return employeeMap;
  }, [report]);

  // ==========================================================
  // GET SERVICE BILL INFO
  // ==========================================================

  function getServiceBillInfo(group, employee) {
    const monthKey = group?.date ? dayjs(group.date).format("YYYY-MM") : "";

    const key = `${monthKey}-${employee?.employeeId}`;

    const monthlyData = monthlyEmployeePerformance[key] || {
      obtainedMark: 0,
      totalMark: 0,
      percentage: 0,
    };

    let threshold = Number(serviceBillMinPercentage || 0);

    // Safety
    if (threshold < 0) threshold = 0;
    if (threshold > 100) threshold = 100;

    const originalServiceBill = Number(employee?.serviceBill) || 0;

    const eligible =
      monthlyData.totalMark > 0 && monthlyData.percentage >= threshold;

    return {
      ...monthlyData,

      threshold,

      originalServiceBill,

      eligible,

      payableServiceBill: eligible ? originalServiceBill : 0,
    };
  }

  // ==========================================================
  // Print
  // ==========================================================

  function handlePrint() {
    const params = new URLSearchParams();

    if (sector?.value) {
      params.append("sectorId", sector.value);
    }

    if (department?.value) {
      params.append("departmentId", department.value);
    }

    if (assessment?.value) {
      params.append("assessmentId", assessment.value);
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

    if (serviceBillMinPercentage !== "") {
      params.append("serviceBillMinPercentage", serviceBillMinPercentage);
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

    const printPath =
      reportType === "performance"
        ? "/_print/performance-assessment-print"
        : "/_print/kpi-assessment-print";

    const url = `${printPath}?${params.toString()}`;

    window.open(url, "_blank");
  }

  // ==========================================================
  // Loading
  // ==========================================================

  return {
    assessment,
    assessmentFor,
    assessmentForOptions,
    assessmentOptions,
    department,
    departments,
    endDate,
    formatMoney,
    formatPercentage,
    getServiceBillInfo,
    handlePrint,
    handleReset,
    handleSearch,
    loading,
    month,
    openQuestionDetails,
    questionModalOpen,
    report,
    sector,
    sectors,
    selectedQuestionGroup,
    serviceBillMinPercentage,
    setAssessment,
    setAssessmentFor,
    setDepartment,
    setEndDate,
    setMonth,
    setQuestionModalOpen,
    setSector,
    setSelectedQuestionGroup,
    setServiceBillMinPercentage,
    setStartDate,
    setStatus,
    setWeeklyOrMonthly,
    startDate,
    status,
    weeklyOrMonthly,
    closeQuestionDetails,
  };
}
