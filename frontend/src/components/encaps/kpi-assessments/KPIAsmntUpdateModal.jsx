import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import Select2 from "react-select";

import KPIQuestionService from "@/services/KPIQuestionService";
import Loading from "@/components/Loading";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import Checkbox from "@/components/ui/Checkbox";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import Button from "@/components/ui/Button";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ReactSelect from "react-select";
import dayjs from "dayjs";
import DepartmentService from "@/services/DepartmentService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const KPIAsmntUpdateModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [assessmentFor, setAsmntFor] = useState("");
  const [totalMark, setTotalMark] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [weeklyOrMonthly, setWeeklyOrMonthly] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");

  // Supp states
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [departments, setDepartments] = useState([]);

  // Matching Questions
  const [assessmentQuestions, setAssessmentQuestions] = useState([]);
  const [questionLoading, setQuestionLoading] = useState(false);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Assessment For -> KPI Question field mapping
  const getQuestionForValue = (assessmentFor) => {
    switch (assessmentFor) {
      case "officer":
        return "forOfficer";

      case "worker":
        return "forWorker";

      case "supervisor":
        return "forSupervisor";

      case "performance officer":
        return "performanceForOfficer";

      case "performance worker":
        return "performanceForWorker";

      case "performance supervisor":
        return "performanceForSupervisor";

      default:
        return "";
    }
  };

  // Load matching questions
  async function loadAssessmentQuestions(departmentId, assessmentFor) {
    if (!departmentId || !assessmentFor) {
      setAssessmentQuestions([]);
      return;
    }

    setQuestionLoading(true);

    try {
      const questionFor = getQuestionForValue(assessmentFor);

      const type = assessmentFor.startsWith("performance")
        ? "For Performance Question"
        : "For KPI Question";

      const data = await new KPIQuestionService().getAll(
        departmentId,
        "",
        type,
        questionFor
      );

      setAssessmentQuestions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("QUESTION LOAD ERROR:", err);
      setAssessmentQuestions([]);
    } finally {
      setQuestionLoading(false);
    }
  }

  // Department / Assessment For change হলে questions reload
  useEffect(() => {
    loadAssessmentQuestions(departmentId, assessmentFor);
  }, [departmentId, assessmentFor]);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("name", name);
      payload.append("assessmentFor", assessmentFor);
      payload.append("departmentId", departmentId);
      payload.append("weeklyOrMonthly", weeklyOrMonthly);
      payload.append("totalMark", totalMark);
      payload.append("month", `${year}-${month}`);
      payload.append("sectorId", sector?.value);

      const svc = new KPIAssessmentService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "KPI assessment updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  async function init(details) {
    if (!details) return;
    try {
      setName(details?.name || "");
      setTotalMark(details?.totalMark);
      setDepartmentId(details.department?.id || "");
      setAsmntFor(details?.assessmentFor);
      setWeeklyOrMonthly(details?.weeklyOrMonthly);

      const dateString = dayjs(details?.month).format("YYYY-MM-DD")?.split("-");
      setMonth(parseInt(dateString[1]));
      setYear(dateString[0]);

      const secData = await new SectorService().getOne(details.sector?.id);
      const secList = await new SectorService().options();
      const depData = await new DepartmentService().getAll();

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));

      setSectors(secList);
      setSector({
        label: sectorLabel(secData),
        value: secData?.id,
        code: secData?.sectorCode,
      });
      setDepartments(deps);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    init(details);
  }, [details]);

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-5xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update KPI Assessment"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        {/* Matching Questions */}
        {departmentId && assessmentFor ? (
          <div className="mb-4 border border-primary-500 rounded-md p-3">
            <div className="flex items-center justify-between mb-2">
              <h5 className="font-semibold">
                Questions for Selected Department & Assessment
              </h5>

              <span className="text-sm">
                Total Questions: {assessmentQuestions?.length || 0}
              </span>
            </div>

            {questionLoading ? (
              <div className="py-3">
                <Loading />
              </div>
            ) : assessmentQuestions?.length > 0 ? (
              <div className="space-y-2">
                {assessmentQuestions.map((item, index) => (
                  <div
                    key={item?.id || index}
                    className="flex items-start gap-3 border-b border-slate-600 py-2"
                  >
                    <div className="font-semibold min-w-[40px]">
                      Q{index + 1}
                    </div>

                    <div className="flex-1">{item?.question}</div>

                    <div className="min-w-[100px] text-right">
                      Mark: {item?.perQueMark ?? "-"}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-3 text-slate-500">
                No matching questions found.
              </div>
            )}
          </div>
        ) : (
          <div className="mb-4 border border-dashed border-slate-500 rounded-md p-3">
            Please select Department and Assessment For to view questions.
          </div>
        )}

        <div className="flex gap-4">
          <div className="w-1/2">
            <Textinput
              label="Name"
              placeholder="Assessment Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Select
              label="Assessment For"
              value={assessmentFor}
              options={[
                { label: "Officer", value: "officer" },
                { label: "Worker", value: "worker" },
                { label: "Supervisor", value: "supervisor" },
                {
                  label: "Performance Officer",
                  value: "performance officer",
                },
                {
                  label: "Performance Worker",
                  value: "performance worker",
                },
                {
                  label: "Performance Supervisor",
                  value: "performance supervisor",
                },
              ]}
              onChange={(e) => setAsmntFor(e.target.value)}
            />
            <Select
              label="Weekly\Monthly"
              value={weeklyOrMonthly}
              options={[
                {
                  label: "Weekly",
                  value: "Weekly",
                },
                {
                  label: "Monthly",
                  value: "Monthly",
                },
              ]}
              onChange={(e) => setWeeklyOrMonthly(e.target.value)}
            />
            <Textinput
              label="Total Mark"
              placeholder="Total Mark"
              value={totalMark}
              onChange={(e) => setTotalMark(e.target.value)}
              required
            />
          </div>
          <div className="w-1/2">
            <div className="">
              <label className="form-label">Sector</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={sectors}
                value={sector}
                onChange={setSector}
              />
            </div>
            <Select
              label="Department"
              placeholder="Select Department"
              options={departments}
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
            />
            <Select
              label={"Select month"}
              placeholder="Select month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              options={[
                { label: "January", value: 1 },
                { label: "February", value: 2 },
                { label: "March", value: 3 },
                { label: "April", value: 4 },
                { label: "May", value: 5 },
                { label: "June", value: 6 },
                { label: "July", value: 7 },
                { label: "August", value: 8 },
                { label: "September", value: 9 },
                { label: "October", value: 10 },
                { label: "November", value: 11 },
                { label: "December", value: 12 },
              ]}
            />
            <Select
              label={"Select year"}
              placeholder="Select year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              options={[
                { label: "2024", value: 2024 },
                { label: "2025", value: 2025 },
                { label: "2026", value: 2026 },
                { label: "2027", value: 2027 },
              ]}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default KPIAsmntUpdateModal;
