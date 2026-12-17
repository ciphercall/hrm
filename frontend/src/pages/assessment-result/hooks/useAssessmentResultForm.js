import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import AssessmentResultService from "@/services/AssessmentResultService";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import KPIQuestionService from "@/services/KPIQuestionService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import { audiences, frequencies } from "../../kpi-assessment/assessmentFields";
import {
  parseDetails,
  detailKeys,
  questionConfig,
  validateMarks,
  resultPayload,
} from "../resultFields";

// API response-এর সম্ভাব্য envelope থেকে list বের করে একই form shape দেয়।
const list = (data) =>
  Array.isArray(data)
    ? data
    : data?.mergedData || data?.data?.data || data?.data || [];

// Add/edit form-এর প্রাথমিক scope field এক জায়গা থেকে তৈরি করে।
const emptyForm = () => ({
  date: dayjs().format("YYYY-MM-DD"),
  sectorId: "",
  departmentId: "",
  assessmentId: "",
  weeklyOrMonthly: "",
  audience: "",
});

/** Assessment result form-এর API, state, validation ও save workflow সামলায়। */
export default function useAssessmentResultForm(id) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const running = useRef(false);
  const loadGuard = useRef(false);
  const [form, setForm] = useState(emptyForm);
  const [options, setOptions] = useState({
    sectors: [],
    departments: [],
    assessments: [],
  });
  const [assessment, setAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Dropdown options ও edit-এর saved result একবারে load করে form প্রস্তুত করে।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setReady(false);

    async function init() {
      try {
        const [sectors, departments, assessments, saved] = await Promise.all([
          new SectorService().getSecList(),
          new DepartmentService().getAll(),
          new KPIAssessmentService().getAll(),
          edit ? new AssessmentResultService().getOne(id) : null,
        ]);
        let current = null;
        let loadedQuestions = [];

        if (edit) {
          if (!saved?.id) throw Error();
          current = await new KPIAssessmentService().getOne(
            saved.assesment?.id ?? saved.assessmentId
          );
          const config = questionConfig(current.assessmentFor);
          const departmentId =
            current.department?.id ??
            saved.department?.id ??
            saved.departmentId;
          if (config) {
            loadedQuestions = list(
              await new KPIQuestionService().getAll(
                departmentId,
                "",
                config.questionType,
                config.questionFor
              )
            );
          }
        }

        if (!active) return;
        setOptions({
          sectors: list(sectors),
          departments: list(departments),
          assessments: list(assessments),
        });
        if (edit) {
          setForm({
            date: String(saved.date || "").slice(0, 10),
            sectorId: saved.sector?.id ?? saved.sectorId ?? "",
            departmentId:
              current.department?.id ??
              saved.department?.id ??
              saved.departmentId ??
              "",
            assessmentId: current.id,
            weeklyOrMonthly: saved.weeklyOrMonthly || current.weeklyOrMonthly,
            audience: current.assessmentFor,
          });
          setAssessment(current);
          setQuestions(loadedQuestions);
          setRows(parseDetails(saved.details));
        }
        setReady(true);
      } catch {
        if (active) setError("Unable to load assessment form. Please retry.");
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Mark grid-এর question key ও প্রতি প্রশ্নের allowed maximum নির্ণয় করে।
  const keys = detailKeys(rows).filter((key) => /^Q\d+$/.test(key));
  const assessmentMax = questions.length
    ? edit
      ? Number(assessment?.totalMark) / questions.length
      : Number(assessment?.totalMark) / questions.length
    : keys.length
      ? Number(assessment?.totalMark) / keys.length
      : 0;
  const max = Number.isFinite(assessmentMax) ? assessmentMax : null;

  // Current scope অনুযায়ী dropdown option তৈরি করে এবং assessment filter করে।
  const choices = {
    sectorId: options.sectors.map((row) => ({
      value: row.id,
      label: sectorLabel(row),
      code: row.sectorCode,
    })),
    departmentId: options.departments.map((row) => ({
      value: row.id,
      label: row.name,
    })),
    weeklyOrMonthly: frequencies,
    audience: audiences,
    assessmentId: options.assessments
      .filter(
        (row) =>
          String(row.sector?.id ?? row.sectorId) === String(form.sectorId) &&
          String(row.department?.id ?? row.departmentId) ===
            String(form.departmentId) &&
          String(row.weeklyOrMonthly || "").toLowerCase() ===
            String(form.weeklyOrMonthly).toLowerCase() &&
          String(row.assessmentFor || "").toLowerCase() ===
            String(form.audience).toLowerCase()
      )
      .map((row) => ({ value: row.id, label: row.name })),
  };

  // Scope input বদলালে assessment selection ও create mode-এর পুরোনো marks reset করে।
  function update(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key !== "date" && key !== "assessmentId" ? { assessmentId: "" } : {}),
    }));
    if (!edit) {
      setRows([]);
      setAssessment(null);
      setQuestions([]);
    }
  }

  // Create form-এর scope, employee rows ও errors default অবস্থায় ফিরিয়ে দেয়।
  function reset() {
    if (edit) return;
    setForm(emptyForm());
    setRows([]);
    setAssessment(null);
    setQuestions([]);
    setError("");
  }

  // Scope অনুযায়ী eligible employees, questions ও assessment load করে marks grid বানায়।
  async function load() {
    if (loadGuard.current) return;
    loadGuard.current = true;
    setBusy(true);
    setError("");
    try {
      const config = questionConfig(form.audience);
      const [facilities, questionRows, current] = await Promise.all([
        new EmployeeFacilityService().getAll(
          form.sectorId,
          "",
          "approved",
          "",
          "",
          1,
          1000
        ),
        new KPIQuestionService().getAll(
          form.departmentId,
          "",
          config.questionType,
          config.questionFor
        ),
        new KPIAssessmentService().getOne(form.assessmentId),
      ]);
      const matchingQuestions = list(questionRows);
      if (!matchingQuestions.length)
        throw Error("No matching questions found.");
      const employees = list(facilities).filter(
        (row) =>
          String(row.designation?.facilityType || "")
            .trim()
            .toLowerCase() === config.employeeType &&
          String(row.status).toLowerCase() === "approved" &&
          row.jDate &&
          dayjs(row.jDate).isValid() &&
          !dayjs(row.jDate).isAfter(dayjs(form.date).endOf("month"), "day")
      );
      if (!employees.length)
        throw Error("No eligible employees found for this assessment.");

      setRows(
        employees.map((employee) => ({
          Employee: employee.employeeName,
          employeeId: employee.employeeId,
          ...Object.fromEntries(
            matchingQuestions.map((_, index) => ["Q" + (index + 1), 0])
          ),
          Total: 0,
        }))
      );
      setQuestions(matchingQuestions);
      setAssessment(current);
    } catch (cause) {
      setError(cause.message || "Unable to load employee marks.");
    } finally {
      loadGuard.current = false;
      setBusy(false);
    }
  }

  // Scope থেকে employees load করে, marks থাকলে validate করে সরাসরি save করে।
  async function next() {
    if (!rows.length) {
      if (
        !form.date ||
        !dayjs(form.date).isValid() ||
        !form.sectorId ||
        !form.departmentId ||
        !form.assessmentId ||
        !form.weeklyOrMonthly ||
        !questionConfig(form.audience)
      ) {
        setError(
          "Choose date, sector, department, frequency, audience and assessment."
        );
        return;
      }
      await load();
      return;
    }

    const validationMessage = validateMarks(rows, max);
    if (validationMessage) {
      setError(validationMessage);
      return;
    }
    setError("");
    if (running.current) return;

    running.current = true;
    setSaving(true);
    try {
      const service = new AssessmentResultService();
      if (edit) await service.update(id, resultPayload(form, rows, true));
      else await service.create(resultPayload(form, rows));
      toast.success(
        edit ? "Assessment result updated" : "Assessment result created"
      );
      navigate("/asmnt-results");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save assessment result."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  return {
    edit,
    form,
    assessment,
    questions,
    rows,
    setRows,
    loading,
    busy,
    saving,
    ready,
    error,
    setError,
    retry,
    setRetry,
    keys,
    max,
    choices,
    update,
    reset,
    next,
  };
}
